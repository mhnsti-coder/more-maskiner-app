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

  const callerClient = createClient(url, anon, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const token = authorization.replace(/^Bearer\s+/i, "").trim();
  if (!token) return reply({ error: "Du måste vara inloggad." }, 401, origin);
  const { data: callerData, error: callerError } = await callerClient.auth.getUser(token);
  const caller = callerData?.user;
  if (callerError || !caller) return reply({ error: "Du måste vara inloggad." }, 401, origin);

  let body: { companyId?: string; userId?: string };
  try {
    const parsed = await req.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return reply({ error: "Ogiltig begäran." }, 400, origin);
    body = parsed;
  } catch {
    return reply({ error: "Ogiltig begäran." }, 400, origin);
  }
  const companyId = body.companyId;
  const userId = body.userId;
  if (typeof companyId !== "string" || !UUID_RE.test(companyId) || typeof userId !== "string" || !UUID_RE.test(userId))
    return reply({ error: "Ogiltigt företag eller användarkonto." }, 400, origin);

  const { data: membership, error: membershipError } = await callerClient.from("company_members")
    .select("role").eq("company_id", companyId).eq("user_id", caller.id).maybeSingle();
  if (membershipError) return reply({ error: "Kunde inte kontrollera företagsbehörigheten." }, 500, origin);
  if (!membership || !["owner", "admin"].includes(membership.role))
    return reply({ error: "Endast företagsägare och administratörer får skicka återställningslänkar." }, 403, origin);

  const admin = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: company, error: companyError } = await admin.from("companies")
    .select("is_blocked").eq("id", companyId).maybeSingle();
  if (companyError || !company) return reply({ error: "Företaget kunde inte hittas." }, 404, origin);
  if (company.is_blocked) return reply({ error: "Företaget är tillfälligt spärrat. Lösenordsåterställning via företaget är pausad." }, 403, origin);
  const { data: targetMembership, error: targetMembershipError } = await admin.from("company_members")
    .select("user_id,role").eq("company_id", body.companyId).eq("user_id", userId).maybeSingle();
  if (targetMembershipError) return reply({ error: "Kunde inte kontrollera medarbetarens företagskoppling." }, 500, origin);
  if (!targetMembership) return reply({ error: "Användaren tillhör inte det här företaget." }, 404, origin);
  if (membership.role === "admin" && targetMembership.role !== "member") return reply({ error: "Administratörer kan endast återställa lösenord för medarbetare, inte för andra administratörer eller ägaren." }, 403, origin);
  if (targetMembership.role === "owner") return reply({ error: "Ägarens lösenord kan inte återställas av företagsadministrationen." }, 403, origin);

  const { data: targetData, error: targetError } = await admin.auth.admin.getUserById(userId);
  const targetEmail = targetData?.user?.email;
  if (targetError || !targetEmail) return reply({ error: "Användarens e-postadress kunde inte hämtas." }, 404, origin);

  // Always return password recovery to the active ByggKalk Preview, never the legacy MÖRE Site URL.
  const redirectTo = "https://more-maskiner-app-git-byggkalk-boxar-och-fr-dfebce-mhnsti-coder.vercel.app";
  const mailClient = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
  const { error: resetError } = await mailClient.auth.resetPasswordForEmail(targetEmail, { redirectTo });
  if (resetError) {
    const rateLimited = resetError.status === 429 || /rate limit|too many requests/i.test(resetError.message || "");
    return reply({
      error: rateLimited
        ? "Supabase har tillfälligt begränsat antalet återställningsmejl. Vänta innan du försöker igen."
        : "Återställningsmejlet kunde inte skickas. Försök igen senare eller kontrollera e-postinställningarna.",
    }, rateLimited ? 429 : 502, origin);
  }

  return reply({ success: true }, 200, origin);
});
