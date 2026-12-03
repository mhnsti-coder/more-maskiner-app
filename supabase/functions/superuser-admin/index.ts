import { createClient } from "npm:@supabase/supabase-js@2";

const allowedOrigins = new Set([
  "https://byggkalk-test.vercel.app",
  "http://localhost:5173",
  "http://127.0.0.1:5173",
]);
const corsHeaders = (origin: string | null) => ({
  "Access-Control-Allow-Origin": origin && allowedOrigins.has(origin) ? origin : "https://byggkalk-test.vercel.app",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
});
const reply = (body: unknown, status = 200, origin: string | null = null) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders(origin), "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  const origin = req.headers.get("Origin");
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders(origin) });
  if (origin && !allowedOrigins.has(origin)) return reply({ error: "Origin not allowed." }, 403, origin);
  if (req.method !== "POST") return reply({ error: "Method not allowed" }, 405, origin);
  const url = Deno.env.get("SUPABASE_URL"), anon = Deno.env.get("SUPABASE_ANON_KEY");
  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"), authorization = req.headers.get("Authorization");
  if (!url || !anon || !service || !authorization) return reply({ error: "Server configuration or authorization is missing." }, 500, origin);

  const callerClient = createClient(url, anon, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: authData, error: authError } = await callerClient.auth.getUser();
  const caller = authData?.user;
  if (authError || !caller) return reply({ error: "Du måste vara inloggad." }, 401, origin);
  const { data: allowed, error: roleError } = await callerClient.rpc("is_superuser");
  if (roleError || allowed !== true) return reply({ error: "Endast global superuser har åtkomst." }, 403, origin);

  let body: { action?: string; email?: string; fullName?: string; userId?: string; companyId?: string; role?: string; ban?: boolean };
  try { body = await req.json(); } catch { return reply({ error: "Ogiltig begäran." }, 400, origin); }
  const admin = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
  const audit = async (action: string, targetUserId: string | null, details: Record<string, unknown> = {}) => {
    const { error } = await callerClient.rpc("record_superuser_audit", {
      p_action: action, p_target_user_id: targetUserId, p_details: details,
    });
    return error;
  };

  if (body.action === "list_companies") {
    const { data, error } = await admin.from("companies").select("id,name").order("name");
    if (error) return reply({ error: "Kunde inte hämta företag." }, 500, origin);
    return reply({ companies: data || [] }, 200, origin);
  }

  if (body.action === "list_users") {
    const users = [];
    for (let page = 1; page <= 100; page++) {
      const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
      if (error) return reply({ error: "Kunde inte hämta användarkonton." }, 500, origin);
      users.push(...data.users);
      if (data.users.length < 1000) break;
    }
    const { data: memberships, error: memberError } = await admin.from("company_members")
      .select("user_id, company_id, role, full_name, companies(name)");
    if (memberError) return reply({ error: "Kunde inte hämta företagskopplingar." }, 500, origin);
    const { data: superusers } = await admin.schema("private").from("superuser_accounts").select("user_id").eq("active", true);
    const superuserIds = new Set((superusers || []).map(row => row.user_id));
    return reply({ users: users.map(user => ({
      id: user.id, email: user.email, full_name: user.user_metadata?.full_name || "",
      created_at: user.created_at, last_sign_in_at: user.last_sign_in_at,
      banned_until: user.banned_until, is_superuser: superuserIds.has(user.id),
      memberships: (memberships || []).filter(row => row.user_id === user.id).map(row => ({
        ...row, company_name: row.companies?.name || row.company_id,
      })),
    })) }, 200, origin);
  }

  if (body.action === "invite_user") {
    const email = String(body.email || "").trim().toLowerCase(), fullName = String(body.fullName || "").trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || fullName.length > 120) return reply({ error: "Ange en giltig e-postadress och ett namn på högst 120 tecken." }, 400, origin);
    const { data, error } = await admin.auth.admin.inviteUserByEmail(email, {
      data: fullName ? { full_name: fullName } : {}, redirectTo: Deno.env.get("APP_URL") || undefined,
    });
    if (error || !data.user) return reply({ error: error?.message || "Inbjudan kunde inte skickas." }, 400, origin);
    const auditError = await audit("invite_user", data.user.id, { email });
    if (auditError) return reply({ error: "Kontot skapades men revisionsloggen kunde inte sparas. Kontakta systemansvarig." }, 500, origin);
    return reply({ success: true, user: { id: data.user.id, email: data.user.email } }, 200, origin);
  }

  if (body.action === "update_user") {
    const userId = String(body.userId || ""), email = body.email === undefined ? undefined : String(body.email).trim().toLowerCase();
    const fullName = body.fullName === undefined ? undefined : String(body.fullName).trim();
    if (!userId || (email !== undefined && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) || (fullName !== undefined && fullName.length > 120)) return reply({ error: "Ogiltiga kontouppgifter." }, 400, origin);
    const attributes: Record<string, unknown> = {};
    if (email !== undefined) attributes.email = email;
    if (fullName !== undefined) attributes.user_metadata = { full_name: fullName };
    const { data, error } = await admin.auth.admin.updateUserById(userId, attributes);
    if (error) return reply({ error: error.message }, 400, origin);
    const auditError = await audit("update_user", userId, { email_changed: email !== undefined, name_changed: fullName !== undefined });
    if (auditError) return reply({ error: "Kontot ändrades men revisionsloggen kunde inte sparas." }, 500, origin);
    return reply({ success: true, user: { id: data.user.id, email: data.user.email } }, 200, origin);
  }

  if (body.action === "set_ban") {
    const userId = String(body.userId || "");
    if (!userId || userId === caller.id) return reply({ error: "Du kan inte inaktivera ditt eget superuser-konto." }, 400, origin);
    const { error } = await admin.auth.admin.updateUserById(userId, { ban_duration: body.ban === true ? "876000h" : "none" });
    if (error) return reply({ error: error.message }, 400, origin);
    const auditError = await audit(body.ban ? "deactivate_user" : "reactivate_user", userId);
    if (auditError) return reply({ error: "Kontostatus ändrades men revisionsloggen kunde inte sparas." }, 500, origin);
    return reply({ success: true }, 200, origin);
  }

  if (body.action === "delete_user") {
    const userId = String(body.userId || "");
    if (!userId || userId === caller.id) return reply({ error: "Du kan inte ta bort ditt eget superuser-konto." }, 400, origin);
    const auditError = await audit("delete_user_requested", userId);
    if (auditError) return reply({ error: "Borttagningen stoppades eftersom revisionsloggen inte kunde sparas." }, 500, origin);
    const { error } = await admin.auth.admin.deleteUser(userId, false);
    if (error) return reply({ error: error.message }, 400);
    return reply({ success: true }, 200, origin);
  }

  if (body.action === "set_membership") {
    const userId = String(body.userId || ""), companyId = String(body.companyId || ""), role = body.role;
    if (!userId || !companyId || !["owner", "admin", "member"].includes(String(role))) return reply({ error: "Ogiltig företagskoppling eller roll." }, 400, origin);
    const { error } = await admin.from("company_members").upsert({ user_id: userId, company_id: companyId, role, invited_by: caller.id }, { onConflict: "company_id,user_id" });
    if (error) return reply({ error: error.message }, 400);
    const auditError = await audit("set_membership", userId, { company_id: companyId, role });
    if (auditError) return reply({ error: "Företagskopplingen ändrades men revisionsloggen kunde inte sparas." }, 500, origin);
    return reply({ success: true });
  }

  if (body.action === "remove_membership") {
    const userId = String(body.userId || ""), companyId = String(body.companyId || "");
    if (!userId || !companyId) return reply({ error: "Ogiltig företagskoppling." }, 400, origin);
    const { error } = await admin.from("company_members").delete().eq("user_id", userId).eq("company_id", companyId);
    if (error) return reply({ error: error.message }, 400);
    const auditError = await audit("remove_membership", userId, { company_id: companyId });
    if (auditError) return reply({ error: "Företagskopplingen togs bort men revisionsloggen inte kunde sparas." }, 500, origin);
    return reply({ success: true });
  }
  return reply({ error: "Okänd åtgärd." }, 400, origin);
});
