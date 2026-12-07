import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

const allowedOrigins = new Set([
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
  "Access-Control-Allow-Origin": isAllowedOrigin(origin) ? origin! : "https://byggkalk-test.vercel.app",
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
  const publicKey = Deno.env.get("VAPID_PUBLIC_KEY"), privateKey = Deno.env.get("VAPID_PRIVATE_KEY");
  const subject = Deno.env.get("VAPID_SUBJECT");
  if (!url || !anon || !service || !authorization) return reply({ error: "Server configuration or authorization is missing." }, 500, origin);
  if (!publicKey || !privateKey || !subject) return reply({ error: "Push is not configured on the server yet." }, 503, origin);

  const callerClient = createClient(url, anon, { global: { headers: { Authorization: authorization } }, auth: { persistSession: false, autoRefreshToken: false } });
  const { data: authData, error: authError } = await callerClient.auth.getUser();
  if (authError || !authData.user) return reply({ error: "Du måste vara inloggad." }, 401, origin);

  let body: { companyId?: string; postId?: string };
  try { body = await req.json(); } catch { return reply({ error: "Ogiltig begäran." }, 400, origin); }
  if (!UUID.test(body.companyId || "") || !UUID.test(body.postId || "")) return reply({ error: "Ogiltigt företags- eller inläggs-ID." }, 400, origin);

  const [{ data: membership, error: membershipError }, { data: superuserFlag, error: superuserError }] = await Promise.all([
    callerClient.from("company_members").select("role").eq("company_id", body.companyId).eq("user_id", authData.user.id).maybeSingle(),
    callerClient.rpc("is_superuser"),
  ]);
  const isGlobalSuperuser = !superuserError && superuserFlag === true;
  const isCompanyManager = !membershipError && Boolean(membership) && ["owner", "admin"].includes(membership.role);
  if (!isCompanyManager && !isGlobalSuperuser)
    return reply({ error: "Endast företagets administratör eller Global Superuser får skicka Interninfo-notiser." }, 403, origin);

  const admin = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: company, error: companyError } = await admin.from("companies")
    .select("is_blocked").eq("id", body.companyId).maybeSingle();
  if (companyError || !company) return reply({ error: "Företaget kunde inte hittas." }, 404, origin);
  if (company.is_blocked) return reply({ error: "Företaget är tillfälligt spärrat. Interninfo-utskick är pausade." }, 403, origin);
  const { data: post, error: postError } = await admin.from("interninfo_posts")
    .select("id,company_id,title,author_id,recipient_user_ids,recipient_scope").eq("id", body.postId).eq("company_id", body.companyId).maybeSingle();
  if (postError || !post) return reply({ error: "Inlägget kunde inte hittas i företaget." }, 404, origin);
  if (post.author_id !== authData.user.id && !isGlobalSuperuser) return reply({ error: "Endast avsändaren eller Global Superuser kan starta pushutskicket." }, 403, origin);

  // Push recipients must match the database visibility scope exactly.
  const scope = post.recipient_scope || (Array.isArray(post.recipient_user_ids) && post.recipient_user_ids.length ? "selected" : "all");
  const addressedIds = Array.isArray(post.recipient_user_ids) ? post.recipient_user_ids : [];
  const [{ data: members, error: membersError }, { data: superusers, error: superusersError }] = await Promise.all([
    admin.from("company_members").select("user_id").eq("company_id", body.companyId),
    scope === "all" || scope === "superuser"
      ? admin.rpc("list_active_superuser_ids")
      : Promise.resolve({ data: [], error: null }),
  ]);
  if (membersError || superusersError) return reply({ error: "Kunde inte kontrollera Interninfos mottagare." }, 500, origin);
  const companyIds = (members || []).map((member) => member.user_id);
  const superuserIds = (superusers || []).map((row: { user_id: string }) => row.user_id);
  const eligibleIds = scope === "superuser"
    ? superuserIds
    : scope === "selected"
      ? addressedIds
      : [...new Set([...companyIds, ...superuserIds])];
  const recipientIds = [...new Set(eligibleIds)].filter((userId) => userId !== authData.user.id);
  if (recipientIds.length === 0) return reply({ success: true, attempted: 0, sent: 0, failed: 0, removed: 0 }, 200, origin);

  const { data: subscriptions, error: subscriptionsError } = await admin.from("interninfo_push_subscriptions")
    .select("id,user_id,endpoint,p256dh,auth_secret")
    .eq("company_id", body.companyId).in("user_id", recipientIds);
  if (subscriptionsError) return reply({ error: "Kunde inte hämta push-prenumerationer." }, 500, origin);

  webpush.setVapidDetails(subject, publicKey, privateKey);
  const payload = JSON.stringify({ title: post.title, body: "Ny information finns i företagets Interninfo.", url: "/" });
  let sent = 0, failed = 0, removed = 0;
  await Promise.all((subscriptions || []).map(async (subscription) => {
    try {
      await webpush.sendNotification({
        endpoint: subscription.endpoint,
        keys: { p256dh: subscription.p256dh, auth: subscription.auth_secret },
      }, payload, { TTL: 60 * 60 });
      sent++;
    } catch (error) {
      failed++;
      const status = (error as { statusCode?: number })?.statusCode;
      if (status === 404 || status === 410) {
        const { error: deleteError } = await admin.from("interninfo_push_subscriptions").delete().eq("id", subscription.id);
        if (!deleteError) removed++;
      }
    }
  }));
  return reply({ success: true, attempted: (subscriptions || []).length, sent, failed, removed }, 200, origin);
});
