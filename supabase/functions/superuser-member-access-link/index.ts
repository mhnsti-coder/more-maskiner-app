import { createClient } from "npm:@supabase/supabase-js@2";

const allowedOrigins = new Set(["https://byggkalk-test.vercel.app","https://more-maskiner-app-git-byggkalk-boxar-och-fr-dfebce-mhnsti-coder.vercel.app","https://more-maskiner-3w9plat6b-mhnsti-coder.vercel.app","http://localhost:5173","http://127.0.0.1:5173"]);
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const isAllowedOrigin = (origin: string | null) => {
  if (!origin) return false;
  if (allowedOrigins.has(origin)) return true;
  try { const parsed = new URL(origin); return parsed.protocol === "https:" && /^more-maskiner-app-(?:git-)?[a-z0-9-]+-mhnsti-coder\.vercel\.app$/.test(parsed.hostname); } catch { return false; }
};
const corsHeaders = (origin: string | null) => ({ "Access-Control-Allow-Origin": isAllowedOrigin(origin) ? origin! : "https://byggkalk-test.vercel.app", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS", "Vary": "Origin" });
const reply = (body: unknown, status = 200, origin: string | null = null) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders(origin), "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  const origin = req.headers.get("Origin");
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders(origin) });
  if (origin && !isAllowedOrigin(origin)) return reply({ error: "Origin not allowed." }, 403, origin);
  if (req.method !== "POST") return reply({ error: "Method not allowed." }, 405, origin);
  const url = Deno.env.get("SUPABASE_URL"), anon = Deno.env.get("SUPABASE_ANON_KEY"), service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const authorization = req.headers.get("Authorization");
  if (!url || !anon || !service || !authorization) return reply({ error: "Serverkonfiguration eller inloggning saknas." }, 500, origin);
  const callerClient = createClient(url, anon, { global: { headers: { Authorization: authorization } }, auth: { persistSession: false, autoRefreshToken: false } });
  const { data: callerData, error: callerError } = await callerClient.auth.getUser();
  const caller = callerData?.user;
  if (callerError || !caller) return reply({ error: "Du måste vara inloggad." }, 401, origin);
  const { data: allowed, error: roleError } = await callerClient.rpc("is_superuser");
  if (roleError || allowed !== true) return reply({ error: "Endast global superuser har åtkomst." }, 403, origin);
  let body: { userId?: string };
  try { const parsed = await req.json(); if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return reply({ error: "Ogiltig begäran." }, 400, origin); body = parsed; }
  catch { return reply({ error: "Ogiltig begäran." }, 400, origin); }
  if (typeof body.userId !== "string" || !UUID_RE.test(body.userId)) return reply({ error: "Ogiltigt användarkonto." }, 400, origin);
  const admin = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: targetData, error: targetError } = await admin.auth.admin.getUserById(body.userId);
  const targetEmail = targetData?.user?.email;
  if (targetError || !targetEmail) return reply({ error: "Användarens registrerade e-postadress kunde inte hämtas." }, 404, origin);
  const { error: auditError } = await callerClient.rpc("record_superuser_audit", { p_action: "send_personal_access_link", p_target_user_id: body.userId, p_details: { target_email: targetEmail } });
  if (auditError) return reply({ error: "Länken skickades inte eftersom revisionsloggen inte kunde sparas." }, 500, origin);
  const redirectTo = "https://more-maskiner-app-git-byggkalk-boxar-och-fr-dfebce-mhnsti-coder.vercel.app";
  const mailClient = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
  const { error: linkError } = await mailClient.auth.signInWithOtp({
    email: targetEmail,
    options: { emailRedirectTo: redirectTo, shouldCreateUser: false },
  });
  if (linkError) { const rateLimited = linkError.status === 429 || /rate limit|too many requests/i.test(linkError.message || ""); return reply({ error: rateLimited ? "Supabase har tillfälligt begränsat antalet inloggningsmejl. Vänta innan du försöker igen." : "Inloggningslänken kunde inte skickas. Kontrollera e-postinställningarna eller försök senare." }, rateLimited ? 429 : 502, origin); }
  return reply({ success: true }, 200, origin);
});
