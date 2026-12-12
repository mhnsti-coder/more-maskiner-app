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

  let body: { companyId?: string; email?: string; fullName?: string; phone?: string; role?: string };
  try {
    const parsed = await req.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed))
      return reply({ error: "Ogiltig begäran." }, 400, origin);
    body = parsed;
  } catch {
    return reply({ error: "Ogiltig begäran." }, 400, origin);
  }

  const companyId = body.companyId;
  const email = String(body.email || "").trim().toLowerCase();
  const fullName = String(body.fullName || "").trim();
  const phone = String(body.phone || "").trim();
  const role = body.role === "admin" ? "admin" : body.role === "member" || !body.role ? "member" : null;
  if (!validUuid(companyId) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !role)
    return reply({ error: "Ange ett giltigt företag, en giltig e-postadress och behörighet." }, 400, origin);
  if (email.length > 254 || fullName.length > 120 || phone.length > 40 || (phone && !/^[+0-9() .-]+$/.test(phone)))
    return reply({ error: "E-postadressen eller namnet är för långt." }, 400, origin);

  const { data: membership, error: membershipError } = await userClient.from("company_members")
    .select("role").eq("company_id", companyId).eq("user_id", caller.id).maybeSingle();
  if (membershipError) return reply({ error: "Kunde inte kontrollera din företagsbehörighet." }, 500, origin);
  if (!membership || !["owner", "admin"].includes(membership.role))
    return reply({ error: "Du saknar behörighet att bjuda in användare." }, 403, origin);
  if (role === "admin" && membership.role !== "owner")
    return reply({ error: "Endast företagsägaren kan bjuda in administratörer." }, 403, origin);

  const admin = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: company, error: companyError } = await admin.from("companies")
    .select("id,is_blocked").eq("id", companyId).maybeSingle();
  if (companyError || !company) return reply({ error: "Företaget kunde inte hittas." }, 404, origin);
  if (company.is_blocked) return reply({ error: "Företaget är tillfälligt spärrat. Inbjudningar kan inte skickas förrän spärren hävs." }, 403, origin);

  let target: { id: string; email?: string; user_metadata?: Record<string, unknown> } | null = null;
  for (let page = 1; page <= 100; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) return reply({ error: "Kunde inte kontrollera användarkonton." }, 500, origin);
    target = data.users.find((user) => user.email?.toLowerCase() === email) || null;
    if (target) break;
    if (data.users.length < 1000) break;
    if (page === 100) return reply({ error: "Användarkatalogen överskrider sökgränsen. Kontakta systemansvarig." }, 503, origin);
  }

  let invited = false;
  if (target) {
    if (target.id === caller.id) return reply({ error: "Du är redan inloggad som denna användare." }, 409, origin);
    const { data: existing, error: existingError } = await admin.from("company_members")
      .select("user_id").eq("company_id", companyId).eq("user_id", target.id).maybeSingle();
    if (existingError) return reply({ error: "Kunde inte kontrollera befintligt medlemskap." }, 500, origin);
    if (existing) return reply({ success: true, invited: false, alreadyMember: true, email, role }, 200, origin);
    if (phone) {
      const { error: phoneError } = await admin.auth.admin.updateUserById(target.id, {
        user_metadata: { ...(target.user_metadata || {}), ...(fullName ? { full_name: fullName } : {}), phone },
      });
      if (phoneError) return reply({ error: "Telefonnumret kunde inte sparas på användarprofilen." }, 400, origin);
    }
  } else {
    const appUrl = Deno.env.get("APP_URL");
    const redirectTo = appUrl && /^https:\/\//.test(appUrl) ? appUrl : (isAllowedOrigin(origin) ? origin! : "https://byggkalk-test.vercel.app");
    const { data, error } = await admin.auth.admin.inviteUserByEmail(email, {
      data: { ...(fullName ? { full_name: fullName } : {}), ...(phone ? { phone } : {}) },
      redirectTo,
    });
    if (error || !data?.user) {
      const rateLimited = error?.status === 429 || /rate limit|too many requests/i.test(error?.message || "");
      return reply({
        error: rateLimited
          ? "Supabase har tillfälligt begränsat antalet e-postutskick. Inbjudan kunde inte skickas just nu. Vänta tills begränsningen har släppt eller konfigurera egen SMTP för företagsutskick."
          : error?.message || "Inbjudan kunde inte skickas.",
      }, rateLimited ? 429 : 400, origin);
    }
    target = data.user;
    invited = true;
  }

  const { error: addError } = await admin.from("company_members").insert({
    company_id: companyId,
    user_id: target.id,
    role,
    invited_by: caller.id,
    full_name: fullName || (typeof target.user_metadata?.full_name === "string" ? target.user_metadata.full_name : null),
  });
  if (addError) {
    if (addError.code === "23505") return reply({ error: "Användaren har redan lagts till i företaget." }, 409, origin);
    return reply({
      error: invited
        ? "Inbjudan skickades, men företagskopplingen kunde inte sparas. Kontakta systemansvarig innan du skickar en ny inbjudan."
        : "Kontot kunde inte kopplas till företaget.",
    }, 500, origin);
  }
  return reply({ success: true, invited, email, role }, 200, origin);
});
