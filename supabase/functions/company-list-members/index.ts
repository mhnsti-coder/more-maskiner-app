import { createClient } from "npm:@supabase/supabase-js@2";

const allowedOrigins = new Set([
  "https://byggkalk-test.vercel.app",
  "https://more-maskiner-app-git-byggkalk-boxar-och-fr-dfebce-mhnsti-coder.vercel.app",
  "https://more-maskiner-app.vercel.app",
  "https://more-maskiner-3w9plat6b-mhnsti-coder.vercel.app",
  "http://localhost:5173",
  "http://127.0.0.1:5173",
]);
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const isAllowedOrigin = (origin: string | null) => {
  if (!origin) return false;
  if (allowedOrigins.has(origin)) return true;
  try {
    const parsed = new URL(origin);
    return parsed.protocol === "https:" && /^more-maskiner-app-(?:git-)?[a-z0-9-]+-mhnsti-coder\.vercel\.app$/.test(parsed.hostname);
  } catch {
    return false;
  }
};
const corsHeaders = (origin: string | null) => ({
  "Access-Control-Allow-Origin": isAllowedOrigin(origin) ? origin! : "https://byggkalk-test.vercel.app",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
});
const reply = (body: unknown, status = 200, origin: string | null = null) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders(origin), "Content-Type": "application/json" } });
const validUuid = (value: unknown): value is string => typeof value === "string" && UUID_RE.test(value);

Deno.serve(async (req) => {
  const origin = req.headers.get("Origin");
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders(origin) });
  if (origin && !isAllowedOrigin(origin)) return reply({ error: "Origin not allowed." }, 403, origin);
  if (req.method !== "POST") return reply({ error: "Method not allowed." }, 405, origin);

  const url = Deno.env.get("SUPABASE_URL");
  const anon = Deno.env.get("SUPABASE_ANON_KEY");
  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const authorization = req.headers.get("Authorization");
  if (!url || !anon || !service || !authorization)
    return reply({ error: "Serverkonfiguration eller inloggning saknas." }, 500, origin);

  const userClient = createClient(url, anon, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const token = authorization.replace(/^Bearer\s+/i, "").trim();
  if (!token) return reply({ error: "Du måste vara inloggad." }, 401, origin);
  const { data: userData, error: userError } = await userClient.auth.getUser(token);
  const caller = userData?.user;
  if (userError || !caller) return reply({ error: "Du måste vara inloggad." }, 401, origin);

  let body: { companyId?: string; action?: string; userId?: string; phone?: string };
  try {
    const parsed = await req.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed))
      return reply({ error: "Ogiltig begäran." }, 400, origin);
    body = parsed;
  } catch {
    return reply({ error: "Ogiltig begäran." }, 400, origin);
  }

  const companyId = body.companyId;
  if (!validUuid(companyId)) return reply({ error: "Ogiltigt företag." }, 400, origin);

  const { data: callerMembership, error: callerMembershipError } = await userClient.from("company_members")
    .select("role").eq("company_id", companyId).eq("user_id", caller.id).maybeSingle();
  if (callerMembershipError) return reply({ error: "Kunde inte kontrollera din företagsbehörighet." }, 500, origin);
  if (!callerMembership)
    return reply({ error: "Du saknar företagskoppling till det valda företaget." }, 403, origin);
  const admin = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
  if (body.action === "update_my_phone") {
    const phone = String(body.phone || "").trim();
    if (phone.length > 40 || (phone && !/^[+0-9() .-]+$/.test(phone)))
      return reply({ error: "Ange ett giltigt telefonnummer på högst 40 tecken." }, 400, origin);
    const { data: company, error: companyError } = await admin.from("companies").select("is_blocked").eq("id", companyId).maybeSingle();
    if (companyError || !company) return reply({ error: "Företaget kunde inte hittas." }, 404, origin);
    if (company.is_blocked) return reply({ error: "Företaget är tillfälligt spärrat." }, 403, origin);
    const { data: ownUser, error: ownUserError } = await admin.auth.admin.getUserById(caller.id);
    if (ownUserError || !ownUser?.user) return reply({ error: "Ditt användarkonto kunde inte hämtas." }, 404, origin);
    const { data, error } = await admin.auth.admin.updateUserById(caller.id, {
      user_metadata: { ...(ownUser.user.user_metadata || {}), phone: phone || null },
    });
    if (error) return reply({ error: "Telefonnumret kunde inte uppdateras." }, 400, origin);
    return reply({ success: true, user_id: caller.id, phone: data.user.user_metadata?.phone || "" }, 200, origin);
  }

  if (body.action === "update_phone" && !["owner", "admin"].includes(callerMembership.role))
    return reply({ error: "Du saknar behörighet att ändra telefonnummer." }, 403, origin);

  if (body.action === "update_phone") {
    const targetId = body.userId;
    const phone = String(body.phone || "").trim();
    if (!validUuid(targetId)) return reply({ error: "Ogiltigt användar-ID." }, 400, origin);
    if (phone.length > 40 || (phone && !/^[+0-9() .-]+$/.test(phone)))
      return reply({ error: "Ange ett giltigt telefonnummer på högst 40 tecken." }, 400, origin);
    const { data: targetMembership, error: targetMembershipError } = await admin.from("company_members")
      .select("user_id,role").eq("company_id", companyId).eq("user_id", targetId).maybeSingle();
    if (targetMembershipError) return reply({ error: "Kunde inte kontrollera användarens företagskoppling." }, 500, origin);
    if (!targetMembership) return reply({ error: "Användaren tillhör inte det valda företaget." }, 404, origin);
    if (targetMembership.role === "owner" || (callerMembership.role === "admin" && targetMembership.role !== "member"))
      return reply({ error: "Du saknar behörighet att ändra telefonnumret för den här användaren." }, 403, origin);
    const { data: company, error: companyError } = await admin.from("companies").select("is_blocked").eq("id", companyId).maybeSingle();
    if (companyError || !company) return reply({ error: "Företaget kunde inte hittas." }, 404, origin);
    if (company.is_blocked) return reply({ error: "Företaget är tillfälligt spärrat." }, 403, origin);
    const { data: target, error: targetError } = await admin.auth.admin.getUserById(targetId);
    if (targetError || !target?.user) return reply({ error: "Användarkontot kunde inte hittas." }, 404, origin);
    const { data, error } = await admin.auth.admin.updateUserById(targetId, {
      user_metadata: { ...(target.user.user_metadata || {}), phone: phone || null },
    });
    if (error) return reply({ error: "Telefonnumret kunde inte uppdateras." }, 400, origin);
    return reply({ success: true, user_id: targetId, phone: data.user.user_metadata?.phone || "" }, 200, origin);
  }
  const { data: company, error: companyError } = await admin.from("companies")
    .select("is_blocked").eq("id", companyId).maybeSingle();
  if (companyError || !company) return reply({ error: "Företaget kunde inte hittas." }, 404, origin);
  if (company.is_blocked) return reply({ error: "Företaget är tillfälligt spärrat." }, 403, origin);
  const { data: memberships, error: membersError } = await admin.from("company_members")
    .select("user_id, role, created_at, full_name")
    .eq("company_id", companyId)
    .order("created_at", { ascending: true });
  if (membersError) return reply({ error: "Kunde inte hämta företagets användare." }, 500, origin);

  const members = await Promise.all((memberships || []).map(async (membership) => {
    const { data, error } = await admin.auth.admin.getUserById(membership.user_id);
    const user = error ? null : data?.user;
    const metadata = user?.user_metadata || {};
    const metadataName = typeof metadata.full_name === "string" ? metadata.full_name.trim() : "";
    const firstName = typeof metadata.first_name === "string"
      ? metadata.first_name.trim()
      : typeof metadata.given_name === "string"
        ? metadata.given_name.trim()
        : typeof metadata.firstName === "string"
          ? metadata.firstName.trim()
          : "";
    const lastName = typeof metadata.last_name === "string"
      ? metadata.last_name.trim()
      : typeof metadata.family_name === "string"
        ? metadata.family_name.trim()
        : typeof metadata.lastName === "string"
          ? metadata.lastName.trim()
          : "";
    const fullName = typeof membership.full_name === "string" ? membership.full_name.trim() : "";
    const email = typeof user?.email === "string" ? user.email.trim() : "";
    // A first name is a valid display name on its own when no surname is available.
    const composedName = [firstName, lastName].filter(Boolean).join(" ");
    const displayName = fullName || metadataName || composedName || firstName || email || "Användare";
    return {
      user_id: membership.user_id,
      role: membership.role,
      created_at: membership.created_at,
      full_name: fullName || metadataName || null,
      email: email || null,
      phone: typeof metadata.phone === "string" ? metadata.phone.trim() : "",
      display_name: displayName,
    };
  }));

  return reply({ success: true, members }, 200, origin);
});
