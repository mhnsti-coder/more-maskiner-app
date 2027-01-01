import { createClient } from "npm:@supabase/supabase-js@2";

const allowedOrigins = new Set([
  "https://app.byggkalk.se",
  "https://byggkalk-test.vercel.app",
  "https://more-maskiner-app-git-byggkalk-boxar-och-fr-dfebce-mhnsti-coder.vercel.app",
  "https://more-maskiner-3w9plat6b-mhnsti-coder.vercel.app",
  "http://localhost:5173",
  "http://127.0.0.1:5173",
]);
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
const cors = (origin: string | null) => ({
  "Access-Control-Allow-Origin": isAllowedOrigin(origin) ? origin! : "https://app.byggkalk.se",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
});
const reply = (body: unknown, status: number, origin: string | null) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors(origin), "Content-Type": "application/json" } });
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

Deno.serve(async (req) => {
  const origin = req.headers.get("Origin");
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(origin) });
  if (origin && !isAllowedOrigin(origin)) return reply({ error: "Origin not allowed." }, 403, origin);
  if (req.method !== "POST") return reply({ error: "Method not allowed." }, 405, origin);
  const url = Deno.env.get("SUPABASE_URL"), anon = Deno.env.get("SUPABASE_ANON_KEY");
  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"), authorization = req.headers.get("Authorization");
  if (!url || !anon || !service || !authorization) return reply({ error: "Server configuration or authorization is missing." }, 500, origin);
  const callerClient = createClient(url, anon, { global: { headers: { Authorization: authorization } }, auth: { persistSession: false, autoRefreshToken: false } });
  const token = authorization.replace(/^Bearer\s+/i, "").trim();
  if (!token) return reply({ error: "Du måste vara inloggad." }, 401, origin);
  const { data: authData, error: authError } = await callerClient.auth.getUser(token);
  if (authError || !authData.user) return reply({ error: "Du måste vara inloggad." }, 401, origin);
  let body: { action?: string; sessionKey?: string; companyId?: string };
  try { body = await req.json(); } catch { return reply({ error: "Ogiltig begäran." }, 400, origin); }
  if (!["heartbeat", "activity", "signout", "list"].includes(body.action || "")) return reply({ error: "Okänd åtgärd." }, 400, origin);
  const admin = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
  if (body.action === "list") {
    const { data: allowed, error: roleError } = await callerClient.rpc("is_superuser");
    if (roleError || allowed !== true) return reply({ error: "Endast global superuser har åtkomst." }, 403, origin);
    const cutoff = new Date(Date.now() - 2 * 60 * 1000).toISOString();
    await admin.from("user_presence_sessions").delete()
      .lt("last_activity_at", cutoff).or(`signed_out_at.lt.${cutoff},signed_out_at.is.null`);
    const { data: rows, error } = await admin.from("user_presence_sessions")
      .select("id,user_id,company_id,last_activity_at,signed_out_at")
      .or(`last_activity_at.gte.${cutoff},signed_out_at.gte.${cutoff}`)
      .order("last_activity_at", { ascending: false });
    if (error) return reply({ error: "Kunde inte hämta närvarolistan." }, 500, origin);
    const userIds = [...new Set((rows || []).map(row => row.user_id))];
    const companyIds = [...new Set((rows || []).map(row => row.company_id).filter(Boolean))];
    const { data: members, error: membersError } = userIds.length
      ? await admin.from("company_members").select("user_id,full_name,company_id,companies(name)").in("user_id", userIds)
      : { data: [], error: null };
    if (membersError) return reply({ error: "Kunde inte hämta användarnamn och företag." }, 500, origin);
    const { data: companies } = companyIds.length ? await admin.from("companies").select("id,name").in("id", companyIds) : { data: [] };
    const { data: activityRows, error: activityError } = userIds.length
      ? await admin.from("user_last_activity").select("user_id,last_activity_at").in("user_id", userIds)
      : { data: [], error: null };
    if (activityError) return reply({ error: "Kunde inte hämta senaste användaraktivitet." }, 500, origin);
    const activityByUser = new Map((activityRows || []).map(row => [row.user_id, row.last_activity_at]));
    const users = new Map<string, { email?: string; user_metadata?: Record<string, unknown> }>();
    for (const id of userIds) {
      const { data } = await admin.auth.admin.getUserById(id);
      if (data?.user) users.set(id, { email: data.user.email, user_metadata: data.user.user_metadata });
    }
    const now = Date.now();
    const presence = (rows || []).map(row => {
      const user = users.get(row.user_id);
      const member = (members || []).find(m => m.user_id === row.user_id);
      const company = (companies || []).find(c => c.id === row.company_id);
      return {
        id: row.id, user_id: row.user_id, email: user?.email || "",
        full_name: member?.full_name || String(user?.user_metadata?.full_name || ""),
        company_name: company?.name || "Inget företag",
        last_activity_at: activityByUser.get(row.user_id) || row.last_activity_at,
        last_seen_at: row.last_activity_at,
        status: !row.signed_out_at && now - new Date(row.last_activity_at).getTime() < 45_000 ? "active" : "recent",
      };
    });
    const deduped = [...presence].sort((a, b) => new Date(b.last_seen_at).getTime() - new Date(a.last_seen_at).getTime())
      .reduce((map, row) => { if (!map.has(row.user_id)) map.set(row.user_id, row); return map; }, new Map<string, typeof presence[number]>()).values();
    return reply({ users: [...deduped] }, 200, origin);
  }
  if (!UUID.test(body.sessionKey || "") || (body.companyId && !UUID.test(body.companyId)))
    return reply({ error: "Ogiltigt sessions- eller företags-ID." }, 400, origin);
  if ((body.action === "heartbeat" || body.action === "activity") && body.companyId) {
    const { data: company, error: companyError } = await admin.from("companies")
      .select("is_blocked").eq("id", body.companyId).maybeSingle();
    if (companyError || !company) return reply({ error: "Företaget kunde inte hittas." }, 404, origin);
    if (company.is_blocked) return reply({ error: "Företaget är tillfälligt spärrat." }, 403, origin);
    const { data: membership, error: membershipError } = await callerClient.from("company_members")
      .select("user_id").eq("company_id", body.companyId).eq("user_id", authData.user.id).maybeSingle();
    if (membershipError || !membership) return reply({ error: "Du tillhör inte det valda företaget." }, 403, origin);
  }
  const timestamp = new Date().toISOString();
  if (body.action === "activity") {
    const { error: activityError } = await admin.from("user_last_activity").upsert({
      user_id: authData.user.id, last_activity_at: timestamp,
    }, { onConflict: "user_id" });
    if (activityError) return reply({ error: "Den senaste användaraktiviteten kunde inte sparas." }, 500, origin);
  }
  const { error } = body.action === "signout"
    ? await admin.from("user_presence_sessions").update({ signed_out_at: timestamp })
        .eq("user_id", authData.user.id).eq("session_key", body.sessionKey)
    : await admin.from("user_presence_sessions").upsert({
        user_id: authData.user.id, session_key: body.sessionKey, company_id: body.companyId || null,
        last_activity_at: timestamp, signed_out_at: null,
      }, { onConflict: "user_id,session_key" });
  if (error) return reply({ error: "Närvaron kunde inte uppdateras." }, 500, origin);
  return reply({ success: true }, 200, origin);
});
