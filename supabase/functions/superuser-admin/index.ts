import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply({ error: "Method not allowed" }, 405);

  const url = Deno.env.get("SUPABASE_URL");
  const anon = Deno.env.get("SUPABASE_ANON_KEY");
  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const authorization = req.headers.get("Authorization");
  if (!url || !anon || !service || !authorization) return reply({ error: "Server configuration or authorization is missing." }, 500);

  const callerClient = createClient(url, anon, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: authData, error: authError } = await callerClient.auth.getUser();
  const caller = authData?.user;
  if (authError || !caller) return reply({ error: "Du måste vara inloggad." }, 401);

  // Authorization is checked against the private database allow-list, never
  // user_metadata, company_members, or a client-provided role.
  const { data: allowed, error: roleError } = await callerClient.rpc("is_superuser");
  if (roleError || allowed !== true) return reply({ error: "Endast global superuser har åtkomst." }, 403);

  let body: { action?: string; email?: string; fullName?: string; userId?: string; companyId?: string; role?: string; ban?: boolean };
  try { body = await req.json(); } catch { return reply({ error: "Ogiltig begäran." }, 400); }

  const admin = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
  const audit = async (action: string, targetUserId: string | null, details: Record<string, unknown> = {}) => {
    await admin.schema("private").from("superuser_audit_log").insert({
      actor_user_id: caller.id, action, target_user_id: targetUserId, details,
    });
  };

  if (body.action === "list_users") {
    const users = [];
    for (let page = 1; page <= 100; page++) {
      const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
      if (error) return reply({ error: "Kunde inte hämta användarkonton." }, 500);
      users.push(...data.users);
      if (data.users.length < 1000) break;
    }
    const { data: memberships, error: memberError } = await admin.from("company_members")
      .select("user_id, company_id, role, full_name, companies(name)");
    if (memberError) return reply({ error: "Kunde inte hämta företagskopplingar." }, 500);
    const safeUsers = users.map(user => ({
      id: user.id, email: user.email, created_at: user.created_at,
      last_sign_in_at: user.last_sign_in_at, banned_until: user.banned_until,
      memberships: (memberships || []).filter(row => row.user_id === user.id),
    }));
    return reply({ users: safeUsers });
  }

  if (body.action === "invite_user") {
    const email = String(body.email || "").trim().toLowerCase();
    const fullName = String(body.fullName || "").trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || fullName.length > 120) {
      return reply({ error: "Ange en giltig e-postadress och ett namn på högst 120 tecken." }, 400);
    }
    const redirectTo = Deno.env.get("APP_URL") || undefined;
    const { data, error } = await admin.auth.admin.inviteUserByEmail(email, {
      data: fullName ? { full_name: fullName } : {}, redirectTo,
    });
    if (error || !data.user) return reply({ error: error?.message || "Inbjudan kunde inte skickas." }, 400);
    await audit("invite_user", data.user.id, { email });
    return reply({ success: true, user: { id: data.user.id, email: data.user.email } });
  }

  if (body.action === "update_user") {
    const userId = String(body.userId || "");
    const email = body.email === undefined ? undefined : String(body.email).trim().toLowerCase();
    const fullName = body.fullName === undefined ? undefined : String(body.fullName).trim();
    if (!userId || (email !== undefined && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) || (fullName !== undefined && fullName.length > 120)) {
      return reply({ error: "Ogiltiga kontouppgifter." }, 400);
    }
    const attributes: Record<string, unknown> = {};
    if (email !== undefined) attributes.email = email;
    if (fullName !== undefined) attributes.user_metadata = { full_name: fullName };
    const { data, error } = await admin.auth.admin.updateUserById(userId, attributes);
    if (error) return reply({ error: error.message }, 400);
    await audit("update_user", userId, { email_changed: email !== undefined, name_changed: fullName !== undefined });
    return reply({ success: true, user: { id: data.user.id, email: data.user.email } });
  }

  if (body.action === "set_ban") {
    const userId = String(body.userId || "");
    if (!userId || userId === caller.id) return reply({ error: "Ogiltigt konto. Du kan inte inaktivera ditt eget superuser-konto." }, 400);
    const banDuration = body.ban === true ? "876000h" : "none";
    const { error } = await admin.auth.admin.updateUserById(userId, { ban_duration: banDuration });
    if (error) return reply({ error: error.message }, 400);
    await audit(body.ban ? "deactivate_user" : "reactivate_user", userId);
    return reply({ success: true });
  }

  if (body.action === "delete_user") {
    const userId = String(body.userId || "");
    if (!userId || userId === caller.id) return reply({ error: "Du kan inte ta bort ditt eget superuser-konto." }, 400);
    const { error } = await admin.auth.admin.deleteUser(userId, false);
    if (error) return reply({ error: error.message }, 400);
    await audit("delete_user", userId);
    return reply({ success: true });
  }

  if (body.action === "set_membership") {
    const userId = String(body.userId || "");
    const companyId = String(body.companyId || "");
    const role = body.role;
    if (!userId || !companyId || !["owner", "admin", "member"].includes(String(role))) {
      return reply({ error: "Ogiltig företagskoppling eller roll." }, 400);
    }
    const { error } = await admin.from("company_members").upsert({
      user_id: userId, company_id: companyId, role, invited_by: caller.id,
    }, { onConflict: "company_id,user_id" });
    if (error) return reply({ error: error.message }, 400);
    await audit("set_membership", userId, { company_id: companyId, role });
    return reply({ success: true });
  }

  if (body.action === "remove_membership") {
    const userId = String(body.userId || "");
    const companyId = String(body.companyId || "");
    if (!userId || !companyId) return reply({ error: "Ogiltig företagskoppling." }, 400);
    const { error } = await admin.from("company_members").delete().eq("user_id", userId).eq("company_id", companyId);
    if (error) return reply({ error: error.message }, 400);
    await audit("remove_membership", userId, { company_id: companyId });
    return reply({ success: true });
  }

  return reply({ error: "Okänd åtgärd." }, 400);
});
