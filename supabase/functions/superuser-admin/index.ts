import { createClient } from "npm:@supabase/supabase-js@2";

const allowedOrigins = new Set([
  "https://app.byggkalk.se",
  "https://byggkalk-test.vercel.app",
  "https://more-maskiner-app-git-byggkalk-boxar-och-fr-dfebce-mhnsti-coder.vercel.app",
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
  "Access-Control-Allow-Origin": isAllowedOrigin(origin) ? origin! : "https://app.byggkalk.se",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
});
const reply = (body: unknown, status = 200, origin: string | null = null) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders(origin), "Content-Type": "application/json" } });
const validUuid = (value: unknown): value is string => typeof value === "string" && UUID_RE.test(value);
const errorMessage = (error: unknown) => error instanceof Error ? error.message : "Ett oväntat fel uppstod.";

Deno.serve(async (req) => {
  const origin = req.headers.get("Origin");
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders(origin) });
  if (origin && !isAllowedOrigin(origin)) return reply({ error: "Origin not allowed." }, 403, origin);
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

  let body: { action?: string; email?: string; fullName?: string; userId?: string; companyId?: string; companyName?: string; name?: string; organization_number?: string; street_address?: string; postal_code?: string; city?: string; phone?: string; logo_path?: string; role?: string; ban?: boolean; blocked?: boolean; reason?: string; page?: number; perPage?: number; query?: string; filter?: string };
  try {
    const parsed = await req.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return reply({ error: "Ogiltig begäran." }, 400, origin);
    body = parsed;
  } catch {
    return reply({ error: "Ogiltig begäran." }, 400, origin);
  }

  const admin = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
  const audit = async (action: string, targetUserId: string | null, details: Record<string, unknown> = {}) => {
    const { error } = await callerClient.rpc("record_superuser_audit", {
      p_action: action, p_target_user_id: targetUserId, p_details: details,
    });
    return error;
  };
  const requireUser = async (userId: unknown) => {
    if (!validUuid(userId)) return { user: null, response: reply({ error: "Ogiltigt användar-ID." }, 400, origin) };
    const { data, error } = await admin.auth.admin.getUserById(userId);
    if (error || !data.user) return { user: null, response: reply({ error: "Användarkontot kunde inte hittas." }, 404, origin) };
    return { user: data.user, response: null };
  };
  const isGlobalSuperuser = async (userId: string) => {
    // Use the existing restricted RPC rather than querying the private schema
    // through PostgREST, which may not expose that schema to the service client.
    const { data, error } = await admin.rpc("list_active_superuser_ids");
    if (error) throw new Error("Kunde inte kontrollera superuser-skyddet.");
    return (data || []).some((row: { user_id: string }) => row.user_id === userId);
  };
  if (body.action === "publish_release") {
    const version = String((body as Record<string, unknown>).version || "").trim();
    const title = String((body as Record<string, unknown>).title || "").trim();
    const description = String((body as Record<string, unknown>).description || "").trim();
    if (!version || version.length > 32 || !title || title.length > 120 || description.length > 2000) {
      return reply({ error: "Ange versionsnummer, rubrik och en beskrivning på högst 2 000 tecken." }, 400, origin);
    }
    const { data: existing, error: existingError } = await admin.from("app_release_notes")
      .select("id").eq("version", version).limit(1);
    if (existingError) return reply({ error: "Kunde inte kontrollera befintligt versionsnummer." }, 500, origin);
    if (existing?.length) return reply({ error: "Det finns redan en publicerad post med det versionsnumret." }, 409, origin);
    const auditError = await audit("publish_release", null, { version, title });
    if (auditError) return reply({ error: "Publiceringen stoppades eftersom revisionsloggen inte kunde sparas." }, 500, origin);
    const { data, error } = await admin.from("app_release_notes")
      .insert({ version, title, description, created_by: caller.id })
      .select("id,version,title,description,created_at").single();
    if (error) return reply({ error: "Versionsposten kunde inte sparas." }, 500, origin);
    return reply({ success: true, release: data }, 200, origin);
  }

  if (body.action === "create_company") {
    const companyName = String(body.companyName || "").trim();
    if (!companyName || companyName.length > 160)
      return reply({ error: "Ange ett företagsnamn på högst 160 tecken." }, 400, origin);
    const auditError = await audit("create_company_requested", null, { company_name: companyName });
    if (auditError) return reply({ error: "Företaget kunde inte skapas eftersom revisionsloggen inte kunde sparas." }, 500, origin);
    const details = {
      organization_number: String(body.organization_number || "").trim(),
      street_address: String(body.street_address || "").trim(),
      postal_code: String(body.postal_code || "").trim(),
      city: String(body.city || "").trim(),
      phone: String(body.phone || "").trim(),
      email: String(body.email || "").trim(),
      logo_path: String(body.logo_path || "").trim(),
    };
    if (details.logo_path.length > 500 || details.organization_number.length > 32 || details.street_address.length > 200 ||
        details.postal_code.length > 20 || details.city.length > 100 ||
        details.phone.length > 40 || details.email.length > 254 ||
        (details.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(details.email))) {
      return reply({ error: "Kontrollera företagsuppgifterna och e-postadressen." }, 400, origin);
    }
    const { data, error } = await admin.from("companies")
      .insert({ name: companyName, created_by: caller.id, updated_at: new Date().toISOString(), ...details })
      .select("id,name,organization_number,street_address,postal_code,city,phone,email,logo_path").single();
    if (error) return reply({ error: error.message }, 400, origin);
    const { error: membershipError } = await admin.from("company_members").upsert({
      user_id: caller.id, company_id: data.id, role: "admin", invited_by: caller.id,
    }, { onConflict: "company_id,user_id" });
    if (membershipError) {
      await admin.from("companies").delete().eq("id", data.id);
      return reply({ error: "Företaget kunde inte kopplas till skaparen som administratör." }, 500, origin);
    }
    return reply({ success: true, company: data }, 200, origin);
  }

  if (body.action === "update_company") {
    const companyId = body.companyId;
    const details = {
      name: String(body.name || "").trim(),
      organization_number: String(body.organization_number || "").trim(),
      street_address: String(body.street_address || "").trim(),
      postal_code: String(body.postal_code || "").trim(),
      city: String(body.city || "").trim(),
      phone: String(body.phone || "").trim(),
      email: String(body.email || "").trim(),
      logo_path: body.logo_path === undefined ? undefined : String(body.logo_path || "").trim(),
    };
    if (!validUuid(companyId)) return reply({ error: "Ogiltigt företags-ID." }, 400, origin);
    if (!details.name || details.name.length > 160 || details.organization_number.length > 32 ||
        details.street_address.length > 200 || details.postal_code.length > 20 ||
        details.city.length > 100 || details.phone.length > 40 || details.email.length > 254 || (details.logo_path !== undefined && details.logo_path.length > 500) || (details.logo_path !== undefined && details.logo_path.length > 500) ||
        (details.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(details.email))) {
      return reply({ error: "Kontrollera företagsuppgifterna och e-postadressen." }, 400, origin);
    }
    const { data: existing, error: existingError } = await admin.from("companies")
      .select("id,name,organization_number,street_address,postal_code,city,phone,email,logo_path")
      .eq("id", companyId).maybeSingle();
    if (existingError || !existing) return reply({ error: "Företaget kunde inte hittas." }, 404, origin);
    const auditError = await audit("update_company_requested", null, {
      company_id: companyId,
      previous: existing,
      updated: details,
    });
    if (auditError) return reply({ error: "Ändringen stoppades eftersom revisionsloggen inte kunde sparas." }, 500, origin);
    const { data, error } = await admin.from("companies")
      .update({ ...details, updated_at: new Date().toISOString() })
      .eq("id", companyId)
      .select("id,name,organization_number,street_address,postal_code,city,phone,email,logo_path,updated_at")
      .single();
    if (error) return reply({ error: "Företagsuppgifterna kunde inte uppdateras: " + error.message }, 400, origin);
    return reply({ success: true, company: data }, 200, origin);
  }

  if (body.action === "set_company_block") {
    const companyId = body.companyId;
    const blocked = body.blocked;
    const reason = String(body.reason || "").trim();
    if (!validUuid(companyId)) return reply({ error: "Ogiltigt företags-ID." }, 400, origin);
    if (typeof blocked !== "boolean") return reply({ error: "Ange om företaget ska spärras eller få spärren hävd." }, 400, origin);
    if (blocked && (!reason || reason.length > 500))
      return reply({ error: "Ange en orsak på högst 500 tecken innan företaget spärras." }, 400, origin);
    const { data: existing, error: existingError } = await admin.from("companies")
      .select("id,name,is_blocked,blocked_reason").eq("id", companyId).maybeSingle();
    if (existingError || !existing) return reply({ error: "Företaget kunde inte hittas." }, 404, origin);
    if (Boolean(existing.is_blocked) === blocked) return reply({ success: true, unchanged: true }, 200, origin);
    const auditError = await audit(blocked ? "block_company_requested" : "unblock_company_requested", null, {
      company_id: companyId, company_name: existing.name,
      previous_reason: existing.blocked_reason || null, reason: blocked ? reason : null,
    });
    if (auditError) return reply({ error: "Åtgärden stoppades eftersom revisionsloggen inte kunde sparas." }, 500, origin);
    const now = new Date().toISOString();
    const { data, error } = await admin.from("companies").update(blocked
      ? { is_blocked: true, blocked_at: now, blocked_reason: reason, blocked_by: caller.id, updated_at: now }
      : { is_blocked: false, blocked_at: null, blocked_reason: null, blocked_by: null, updated_at: now })
      .eq("id", companyId)
      .select("id,name,is_blocked,blocked_at,blocked_reason,blocked_by")
      .single();
    if (error) return reply({ error: "Företagets spärrstatus kunde inte ändras: " + error.message }, 400, origin);
    return reply({ success: true, company: data }, 200, origin);
  }

  if (body.action === "list_companies") {
    let { data, error } = await admin.from("companies")
      .select("id,name,organization_number,street_address,postal_code,city,phone,email,logo_path,is_blocked,blocked_at,blocked_reason,blocked_by")
      .order("name");
    // The feature remains dormant but does not break the existing Superuser list
    // until the separately approved database migration has been applied.
    if (error && /is_blocked|blocked_at|blocked_reason|blocked_by|column .* does not exist/i.test(error.message || "")) {
      const fallback = await admin.from("companies")
        .select("id,name,organization_number,street_address,postal_code,city,phone,email,logo_path").order("name");
      data = (fallback.data || []).map((company) => ({ ...company, is_blocked: false, blocked_at: null, blocked_reason: null, blocked_by: null }));
      error = fallback.error;
    }
    if (error) return reply({ error: "Kunde inte hämta företag." }, 500, origin);
    return reply({ companies: data || [] }, 200, origin);
  }

  if (body.action === "list_users") {
    const requestedPage = Number(body.page || 1);
    const requestedPerPage = Number(body.perPage || 25);
    const page = Number.isInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
    const perPage = Number.isInteger(requestedPerPage) ? Math.min(50, Math.max(10, requestedPerPage)) : 25;
    const query = String((body as Record<string, unknown>).query || "").trim().toLocaleLowerCase("sv-SE");
    const filter = String((body as Record<string, unknown>).filter || "all");
    if (!["all", "active", "disabled", "unassigned"].includes(filter))
      return reply({ error: "Ogiltigt användarfilter." }, 400, origin);

    // Supabase Auth Admin API exposes users in pages but does not support a
    // global text search. Iterate server-side, filter there, and return only
    // the requested result page to the client.
    const allUsers = [];
    for (let authPage = 1; authPage <= 1000; authPage++) {
      const { data, error } = await admin.auth.admin.listUsers({ page: authPage, perPage: 1000 });
      if (error) return reply({ error: "Kunde inte hämta användarkonton." }, 500, origin);
      allUsers.push(...data.users);
      if (data.users.length < 1000) break;
      if (authPage === 1000) return reply({ error: "Kontolistan överskrider den tillåtna gränsen." }, 500, origin);
    }
    const { data: memberships, error: memberError } = await admin.from("company_members")
      .select("user_id, company_id, role, full_name, companies(name)");
    if (memberError) return reply({ error: "Kunde inte hämta företagskopplingar." }, 500, origin);
    const userIds = allUsers.map((user) => user.id);
    const activityRows = [];
    for (let offset = 0; offset < userIds.length; offset += 500) {
      const batch = userIds.slice(offset, offset + 500);
      const { data, error } = await admin.from("user_last_activity")
        .select("user_id,last_activity_at").in("user_id", batch);
      if (error) return reply({ error: "Kunde inte hämta senaste användaraktivitet." }, 500, origin);
      activityRows.push(...(data || []));
    }
    const activityByUser = new Map(activityRows.map((row) => [row.user_id, row.last_activity_at]));
    const { data: superusers, error: superuserError } = await admin.rpc("list_active_superuser_ids");
    if (superuserError) return reply({ error: "Kunde inte kontrollera systemadministratörer." }, 500, origin);
    const superuserIds = new Set((superusers || []).map((row: { user_id: string }) => row.user_id));
    const mappedUsers = allUsers.map((user) => {
      const userMemberships = (memberships || []).filter((row) => row.user_id === user.id).map((row) => {
        const relatedCompany = Array.isArray(row.companies) ? row.companies[0] : row.companies;
        return { ...row, company_name: relatedCompany?.name || row.company_id };
      });
      const banned = Boolean(user.banned_until && new Date(user.banned_until) > new Date());
      return {
        id: user.id, email: user.email, full_name: user.user_metadata?.full_name || "",
        phone: typeof user.user_metadata?.phone === "string" ? user.user_metadata.phone : "",
        created_at: user.created_at, last_sign_in_at: user.last_sign_in_at,
        last_activity_at: activityByUser.get(user.id) || null,
        banned_until: user.banned_until, is_superuser: superuserIds.has(user.id),
        memberships: userMemberships, _banned: banned,
      };
    });
    const filteredUsers = mappedUsers.filter((user) => {
      const hasCompany = user.memberships.length > 0;
      if (filter === "active" && user._banned) return false;
      if (filter === "disabled" && !user._banned) return false;
      if (filter === "unassigned" && hasCompany) return false;
      if (!query) return true;
      const searchable = [
        user.full_name, user.email,
        ...user.memberships.flatMap((membership) => [membership.company_name, membership.role]),
      ].join(" ").toLocaleLowerCase("sv-SE");
      return searchable.includes(query);
    });
    const total = filteredUsers.length;
    const totalPages = Math.max(1, Math.ceil(total / perPage));
    const safePage = Math.min(page, totalPages);
    const start = (safePage - 1) * perPage;
    const users = filteredUsers.slice(start, start + perPage).map(({ _banned, ...user }) => user);
    return reply({ users, total, page: safePage, perPage, totalPages }, 200, origin);
  }

  if (body.action === "invite_user") {
    const email = String(body.email || "").trim().toLowerCase();
    const fullName = String(body.fullName || "").trim();
    const phone = String(body.phone || "").trim();
    const companyId = body.companyId;
    const role = body.role;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !email || fullName.length > 120 || phone.length > 40 || (phone && !/^[+0-9() .-]+$/.test(phone)) || !validUuid(companyId) || !["admin", "member"].includes(String(role)))
      return reply({ error: "Ange en giltig e-postadress, välj ett företag och en giltig företagsroll." }, 400, origin);
    const { data: company, error: companyError } = await admin.from("companies").select("id").eq("id", companyId).maybeSingle();
    if (companyError || !company) return reply({ error: "Det valda företaget kunde inte hittas." }, 404, origin);
    const auditError = await audit("invite_user_requested", null, { email, company_id: companyId, role });
    if (auditError) return reply({ error: "Inbjudan stoppades eftersom revisionsloggen inte kunde sparas." }, 500, origin);
    const { data: inviteData, error: inviteError } = await admin.auth.admin.inviteUserByEmail(email, {
      data: { ...(fullName ? { full_name: fullName } : {}), ...(phone ? { phone } : {}) }, redirectTo: Deno.env.get("APP_URL") || undefined,
    });
    let targetUser = inviteData?.user || null;
    let invited = Boolean(targetUser && !inviteError);
    if (!targetUser) {
      const { data: page, error: listError } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
      if (listError) return reply({ error: inviteError?.message || "Inbjudan kunde inte skickas." }, 400, origin);
      targetUser = page.users.find((user) => (user.email || "").toLowerCase() === email) || null;
      if (!targetUser) return reply({ error: inviteError?.message || "Inbjudan kunde inte skickas." }, 400, origin);
    }
    const { error: memberError } = await admin.from("company_members").upsert({
      user_id: targetUser.id, company_id: companyId, role: String(role),
      full_name: fullName || null, invited_by: caller.id,
    }, { onConflict: "company_id,user_id" });
    if (phone) {
      const { error: phoneError } = await admin.auth.admin.updateUserById(targetUser.id, {
        user_metadata: { ...(targetUser.user_metadata || {}), ...(fullName ? { full_name: fullName } : {}), phone },
      });
      if (phoneError) return reply({ error: "Användaren lades till, men telefonnumret kunde inte sparas." }, 500, origin);
    }
    if (memberError) return reply({ error: "Kontot finns, men företagskopplingen kunde inte sparas. Kontrollera användaren i Superuser." }, 500, origin);
    return reply({ success: true, invited, companyId, role, user: { id: targetUser.id, email: targetUser.email } }, 200, origin);
  }

  if (body.action === "update_user") {
    const userId = body.userId;
    const { user, response } = await requireUser(userId);
    if (response) return response;
    const email = body.email === undefined ? undefined : String(body.email).trim().toLowerCase();
    const fullName = body.fullName === undefined ? undefined : String(body.fullName).trim();
    const phone = body.phone === undefined ? undefined : String(body.phone).trim();
    if ((email !== undefined && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) ||
        (fullName !== undefined && fullName.length > 120) ||
        (phone !== undefined && (phone.length > 40 || (phone && !/^[+0-9() .-]+$/.test(phone)))))
      return reply({ error: "Ogiltiga kontouppgifter." }, 400, origin);
    const attributes: Record<string, unknown> = {};
    if (email !== undefined) attributes.email = email;
    if (fullName !== undefined || phone !== undefined) attributes.user_metadata = {
      ...(user!.user_metadata || {}),
      ...(fullName !== undefined ? { full_name: fullName } : {}),
      ...(phone !== undefined ? { phone: phone || null } : {}),
    };
    if (!Object.keys(attributes).length) return reply({ error: "Inga kontouppgifter att ändra." }, 400, origin);
    const auditError = await audit("update_user_requested", userId as string, { email_changed: email !== undefined, name_changed: fullName !== undefined, phone_changed: phone !== undefined });
    if (auditError) return reply({ error: "Ändringen stoppades eftersom revisionsloggen inte kunde sparas." }, 500, origin);
    if (fullName !== undefined) {
      const { error: membershipNameError } = await admin.from("company_members")
        .update({ full_name: fullName || null }).eq("user_id", userId as string);
      if (membershipNameError) return reply({ error: "Kontonamnet kunde inte uppdateras i företagets medlemslistor: " + membershipNameError.message }, 400, origin);
    }
    const { data, error } = await admin.auth.admin.updateUserById(userId as string, attributes);
    if (error) return reply({ error: error.message }, 400, origin);
    return reply({ success: true, user: { id: data.user.id, email: data.user.email, full_name: fullName } }, 200, origin);
  }

  if (body.action === "set_ban") {
    const userId = body.userId;
    const { response } = await requireUser(userId);
    if (response) return response;
    if (userId === caller.id) return reply({ error: "Du kan inte inaktivera ditt eget superuser-konto." }, 400, origin);
    try {
      if (await isGlobalSuperuser(userId as string)) return reply({ error: "Ett globalt superuser-konto kan inte inaktiveras här." }, 409, origin);
    } catch (error) { return reply({ error: errorMessage(error) }, 500, origin); }
    if (typeof body.ban !== "boolean") return reply({ error: "Ange om kontot ska aktiveras eller inaktiveras." }, 400, origin);
    const auditError = await audit(body.ban ? "deactivate_user_requested" : "reactivate_user_requested", userId as string);
    if (auditError) return reply({ error: "Åtgärden stoppades eftersom revisionsloggen inte kunde sparas." }, 500, origin);
    const { error } = await admin.auth.admin.updateUserById(userId as string, { ban_duration: body.ban ? "876000h" : "none" });
    if (error) return reply({ error: error.message }, 400, origin);
    return reply({ success: true }, 200, origin);
  }

  if (body.action === "delete_user") {
    const userId = body.userId;
    const { response } = await requireUser(userId);
    if (response) return response;
    if (userId === caller.id) return reply({ error: "Du kan inte ta bort ditt eget superuser-konto." }, 400, origin);
    try {
      if (await isGlobalSuperuser(userId as string)) return reply({ error: "Ett globalt superuser-konto kan inte tas bort här." }, 409, origin);
      const { data: links, error: linksError } = await admin.from("company_members")
        .select("company_id,role").eq("user_id", userId as string);
      if (linksError) throw new Error("Kunde inte kontrollera användarens företagsansvar.");
      if ((links || []).length > 0) return reply({
        error: "Användaren är fortfarande kopplad till ett företag. Ta bort företagskopplingen innan kontot raderas.",
      }, 409, origin);

    } catch (error) { return reply({ error: errorMessage(error) }, 500, origin); }
    const auditError = await audit("delete_user_requested", userId as string);
    if (auditError) return reply({ error: "Borttagningen stoppades eftersom revisionsloggen inte kunde sparas." }, 500, origin);
    const { error } = await admin.auth.admin.deleteUser(userId as string, false);
    if (error) return reply({ error: error.message }, 400, origin);
    return reply({ success: true }, 200, origin);
  }

  if (body.action === "set_membership") {
    const userId = body.userId, companyId = body.companyId, role = body.role;
    if (!validUuid(userId) || !validUuid(companyId) || !["admin", "member"].includes(String(role)))
      return reply({ error: "Ogiltig företagskoppling eller roll." }, 400, origin);
    const { response } = await requireUser(userId);
    if (response) return response;
    const { data: company, error: companyError } = await admin.from("companies").select("id").eq("id", companyId).maybeSingle();
    if (companyError || !company) return reply({ error: "Företaget kunde inte hittas." }, 404, origin);
    const { data: previousMemberships, error: existingError } = await admin.from("company_members")
      .select("company_id,role").eq("user_id", userId);
    if (existingError) return reply({ error: "Kunde inte kontrollera befintliga företagskopplingar." }, 500, origin);
    const removedRows = (previousMemberships || []).filter((membership) => membership.company_id !== companyId);
    if (removedRows.some((membership) => membership.role === "owner")) return reply({
      error: "Användaren är ägare till ett befintligt företag och kan inte flyttas bort. Ägarskapet måste överlåtas separat först.",
    }, 409, origin);
    for (const membership of removedRows.filter((row) => row.role === "admin")) {
      const { count, error: countError } = await admin.from("company_members")
        .select("user_id", { count: "exact", head: true })
        .eq("company_id", membership.company_id).in("role", ["owner", "admin"]);
      if (countError) return reply({ error: "Kunde inte kontrollera administratörerna i ett av företagen." }, 500, origin);
      if ((count || 0) <= 1) return reply({
        error: "Användaren är sista administratör/ägare i ett av företagen. Utse en ersättare innan användaren flyttas.",
      }, 409, origin);
    }
    const removedCompanyIds = removedRows.map((membership) => membership.company_id);
    const currentMembership = (previousMemberships || []).find((membership) => membership.company_id === companyId);
    const auditError = await audit("change_membership_requested", userId, {
      company_id: companyId, role, previous_company_ids: (previousMemberships || []).map((membership) => membership.company_id),
      removed_company_ids: removedCompanyIds, previous_role: currentMembership?.role || null,
    });
    if (auditError) return reply({ error: "Ändringen stoppades eftersom revisionsloggen inte kunde sparas." }, 500, origin);

    // Säkra först den nya kopplingen. Ta sedan bort alla äldre företagskopplingar
    // så att användarens medlemskap och RLS-baserade dataåtkomst flyttas till ett enda företag.
    const { error: upsertError } = await admin.from("company_members").upsert(
      { user_id: userId, company_id: companyId, role, invited_by: caller.id },
      { onConflict: "company_id,user_id" },
    );
    if (upsertError) return reply({ error: upsertError.message }, 400, origin);

    const { error: removeError } = await admin.from("company_members")
      .delete().eq("user_id", userId).neq("company_id", companyId);
    if (removeError) return reply({
      error: "Den nya kopplingen sparades, men tidigare företagskopplingar kunde inte tas bort. Kontrollera medlemskapet och försök igen.",
      partial_success: true, companyId,
    }, 500, origin);
    return reply({ success: true, companyId, removedMemberships: removedCompanyIds.length }, 200, origin);
  }

  if (body.action === "remove_membership") {
    const userId = body.userId, companyId = body.companyId;
    if (!validUuid(userId) || !validUuid(companyId)) return reply({ error: "Ogiltig företagskoppling." }, 400, origin);
    const { response } = await requireUser(userId);
    if (response) return response;
    const { data: existing, error: existingError } = await admin.from("company_members")
      .select("role").eq("company_id", companyId).eq("user_id", userId).maybeSingle();
    if (existingError) return reply({ error: "Kunde inte kontrollera medlemskapet." }, 500, origin);
    if (!existing) return reply({ error: "Användaren är inte medlem i företaget." }, 404, origin);
    if (existing.role === "owner") return reply({
      error: "Företagsägaren kan inte kopplas bort. Överlåt först ägarskapet med en separat ägaröverföring.",
    }, 409, origin);
    if (existing.role === "admin") {
      const { count, error: adminCountError } = await admin.from("company_members")
        .select("user_id", { count: "exact", head: true })
        .eq("company_id", companyId).in("role", ["owner", "admin"]);
      if (adminCountError) return reply({ error: "Kunde inte kontrollera företagets administratörer." }, 500, origin);
      if ((count || 0) <= 1) return reply({
        error: "Användaren är företagets sista administratör. Lägg först till eller utse en annan administratör.",
      }, 409, origin);
    }
    const auditError = await audit("remove_membership_requested", userId, { company_id: companyId, previous_role: existing.role });
    if (auditError) return reply({ error: "Borttagningen stoppades eftersom revisionsloggen inte kunde sparas." }, 500, origin);
    const { error } = await admin.from("company_members").delete().eq("user_id", userId).eq("company_id", companyId);
    if (error) return reply({ error: error.message }, 400, origin);
    return reply({ success: true }, 200, origin);
  }

  return reply({ error: "Okänd åtgärd." }, 400, origin);
});
