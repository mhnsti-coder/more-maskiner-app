import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Building2, LogIn, UserPlus } from 'lucide-react';
import { requireSupabase, supabase, supabaseConfigured } from './supabase.js';
import ViewportDiagnostics from './ViewportDiagnostics.jsx';

export default function AuthGate({ children }) {
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [memberships, setMemberships] = useState([]);
  const [company, setCompany] = useState(null);
  const [blockedCompany, setBlockedCompany] = useState(null);
  const [isSuperuser, setIsSuperuser] = useState(false);
  const [companyLoading, setCompanyLoading] = useState(false);
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [authFlow, setAuthFlow] = useState(() => { const hash = new URLSearchParams(window.location.hash.slice(1)); const query = new URLSearchParams(window.location.search); return ['invite','recovery'].includes(hash.get('type')) || query.has('code') ? 'set-password' : 'login'; });
  const [authLinkError] = useState(() => {
    const params = new URLSearchParams(window.location.hash.slice(1));
    if (!params.get('error')) return '';
    if (params.get('error_code') === 'otp_expired') return 'Länken har gått ut eller redan använts. Be om en ny inbjudan eller återställningslänk.';
    return 'Länken kunde inte verifieras. Be om en ny inbjudan eller återställningslänk.';
  });
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswordChange, setShowPasswordChange] = useState(false);
  const [changePasswordError, setChangePasswordError] = useState('');
  const [changePasswordNotice, setChangePasswordNotice] = useState('');
  const [changePasswordBusy, setChangePasswordBusy] = useState(false);
  const presenceSessionKey = useRef(null);
  if (!presenceSessionKey.current && typeof crypto !== 'undefined' && crypto.randomUUID) presenceSessionKey.current = crypto.randomUUID();

  const loadMemberships = useCallback(async (userId, keepCompanyId = null) => {
    if (!userId) { setMemberships([]); setCompany(null); return; }
    setCompanyLoading(true);
    let { data, error: loadError } = await requireSupabase()
      .from('company_members')
      .select('company_id, role, company:companies(id, name, logo_path, is_blocked, blocked_at, blocked_reason)')
      .eq('user_id', userId)
      .order('created_at', { ascending: true });
    // Keep the existing app usable before the separately approved schema migration.
    // Once the columns exist, the same query returns the suspension status.
    if (loadError && /is_blocked|blocked_at|blocked_reason|column .* does not exist/i.test(loadError.message || '')) {
      const fallback = await requireSupabase().from('company_members')
        .select('company_id, role, company:companies(id, name, logo_path)')
        .eq('user_id', userId).order('created_at', { ascending: true });
      data = fallback.data;
      loadError = fallback.error;
    }
    if (loadError) {
      setError('Kunde inte hämta företagstillhörighet: ' + loadError.message);
      setMemberships([]); setCompany(null); setBlockedCompany(null);
    } else {
      const allRows = (data || []).map(row => ({
        companyId: row.company_id,
        role: row.role,
        company: Array.isArray(row.company) ? row.company[0] : row.company,
      })).filter(row => row.company?.id);
      const rows = allRows;
      setMemberships(rows);
      const selected = rows.find(row => row.companyId === keepCompanyId) || rows[0] || null;
      const selectedCompany = selected ? { ...selected.company, role: selected.role } : null;
      setCompany(selectedCompany);
      setBlockedCompany(selectedCompany?.is_blocked ? selectedCompany : null);
      const { data: superuserResult, error: superuserError } = await requireSupabase().rpc('is_superuser');
      setIsSuperuser(!superuserError && superuserResult === true);
      setError('');
    }
    setCompanyLoading(false);
  }, []);

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return undefined;
    let registration = null;
    let alive = true;
    const register = async () => {
      try {
        const next = await navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' });
        if (!alive) return;
        registration = next;
        await registration.update();
      } catch {
        // App login and calculations must remain usable if service-worker registration is unavailable.
      }
    };
    register();
    const refresh = () => { if (registration) registration.update().catch(() => {}); };
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      alive = false;
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);

  useEffect(() => {
    if (!supabase) { setAuthLoading(false); return; }
    let mounted = true;
    supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (!mounted) return;
      if (sessionError) setError(sessionError.message);
      setSession(data?.session || null);
      setAuthLoading(false);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!mounted) return;
      if (event === 'PASSWORD_RECOVERY') setAuthFlow('set-password');
      setSession(nextSession);
      if (!nextSession) { setMemberships([]); setCompany(null); setBlockedCompany(null); }
    });
    return () => { mounted = false; listener.subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    if (session?.user?.id) loadMemberships(session.user.id);
    else { setMemberships([]); setCompany(null); setBlockedCompany(null); setIsSuperuser(false); }
  }, [session?.user?.id, loadMemberships]);

  useEffect(() => {
    if (!session?.user?.id || !presenceSessionKey.current) return undefined;
    let lastInteractionAt = Date.now();
    let lastActivitySentAt = 0;
    let lastHeartbeatSentAt = 0;
    const sendPresence = async action => {
      try {
        const { error: presenceError } = await supabase.functions.invoke('user-presence', {
          body: { action, sessionKey: presenceSessionKey.current, companyId: company?.id || null },
        });
        if (presenceError) console.warn('Närvaron kunde inte uppdateras:', presenceError.message);
      } catch (presenceError) {
        console.warn('Närvaron kunde inte uppdateras:', presenceError);
      }
    };
    const recordActivity = (force = false) => {
      const now = Date.now();
      lastInteractionAt = now;
      if (!force && now - lastActivitySentAt < 15000) return;
      lastActivitySentAt = now;
      void sendPresence('activity');
    };
    const refreshHeartbeat = () => {
      const now = Date.now();
      // An open tab alone is not activity. Keep a session present only for
      // two minutes after a real interaction, while storing that interaction separately.
      if (now - lastInteractionAt >= 120000 || now - lastHeartbeatSentAt < 15000) return;
      lastHeartbeatSentAt = now;
      void sendPresence('heartbeat');
    };
    recordActivity(true);
    const heartbeatInterval = window.setInterval(refreshHeartbeat, 30000);
    const events = ['pointerdown', 'keydown', 'touchstart', 'scroll'];
    const handleUserActivity = () => recordActivity();
    events.forEach(event => window.addEventListener(event, handleUserActivity, { passive: true }));
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') recordActivity();
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.clearInterval(heartbeatInterval);
      events.forEach(event => window.removeEventListener(event, handleUserActivity));
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [session?.user?.id, company?.id]);

  const requestPasswordReset = async event => {
    event.preventDefault(); setBusy(true); setError(''); setNotice('');
    const { error: resetError } = await requireSupabase().auth.resetPasswordForEmail(email.trim(), { redirectTo: 'https://more-maskiner-app-git-byggkalk-boxar-och-fr-dfebce-mhnsti-coder.vercel.app' });
    if (resetError) setError('Kunde inte skicka återställningslänken: ' + resetError.message);
    else setNotice('Vi har skickat en länk för att välja ett nytt lösenord. Kontrollera din e-post.');
    setBusy(false);
  };

  const saveNewPassword = async event => {
    event.preventDefault(); setBusy(true); setError(''); setNotice('');
    if (newPassword.length < 8) { setError('Lösenordet måste innehålla minst 8 tecken.'); setBusy(false); return; }
    if (newPassword !== confirmPassword) { setError('Lösenorden stämmer inte överens.'); setBusy(false); return; }
    const { error: updateError } = await requireSupabase().auth.updateUser({ password: newPassword });
    if (updateError) setError('Lösenordet kunde inte sparas: ' + updateError.message);
    else { window.history.replaceState({}, document.title, window.location.pathname + window.location.search); setAuthFlow('login'); setNewPassword(''); setConfirmPassword(''); setNotice('Lösenordet är sparat. Du kan nu använda det för att logga in.'); }
    setBusy(false);
  };

  const changeOwnPassword = async event => {
    event.preventDefault();
    setChangePasswordBusy(true); setChangePasswordError(''); setChangePasswordNotice('');
    if (newPassword.length < 8) { setChangePasswordError('Lösenordet måste innehålla minst 8 tecken.'); setChangePasswordBusy(false); return; }
    if (newPassword !== confirmPassword) { setChangePasswordError('Lösenorden stämmer inte överens.'); setChangePasswordBusy(false); return; }
    const { error: updateError } = await requireSupabase().auth.updateUser({ password: newPassword });
    if (updateError) setChangePasswordError('Lösenordet kunde inte ändras: ' + updateError.message);
    else {
      setNewPassword(''); setConfirmPassword('');
      setChangePasswordNotice('Ditt lösenord har ändrats.');
    }
    setChangePasswordBusy(false);
  };

  const closePasswordChange = () => {
    if (changePasswordBusy) return;
    setShowPasswordChange(false); setNewPassword(''); setConfirmPassword('');
    setChangePasswordError(''); setChangePasswordNotice('');
  };

  const signIn = async event => {
    event.preventDefault(); setBusy(true); setError(''); setNotice('');
    const { error: signInError } = await requireSupabase().auth.signInWithPassword({ email: email.trim(), password });
    if (signInError) setError('Kunde inte logga in. Kontrollera e-post och lösenord.');
    setBusy(false);
  };

  const signUp = async event => {
    event.preventDefault(); setBusy(true); setError(''); setNotice('');
    const { data, error: signUpError } = await requireSupabase().auth.signUp({
      email: email.trim(), password,
      options: { data: { full_name: fullName.trim() } },
    });
    if (signUpError) setError(signUpError.message);
    else if (data.session) setNotice('Kontot är skapat. Nu kan du skapa företagets arbetsyta.');
    else setNotice('Kontot är registrerat. Kontrollera din e-post för att bekräfta adressen och logga sedan in.');
    setBusy(false);
  };

  const createCompany = async event => {
    event.preventDefault(); setBusy(true); setError('');
    const { data, error: createError } = await requireSupabase().rpc('create_company', { p_name: companyName.trim() });
    if (createError) setError('Kunde inte skapa företaget: ' + createError.message);
    else {
      await loadMemberships(session.user.id, data);
      setCompanyName('');
    }
    setBusy(false);
  };

  const signOut = async () => {
    if (session?.user?.id && presenceSessionKey.current) {
      await supabase.functions.invoke('user-presence', { body: { action: 'signout', sessionKey: presenceSessionKey.current } });
    }
    await requireSupabase().auth.signOut(); setCompany(null); setMemberships([]);
  };
  const changeCompany = companyId => {
    const selected = memberships.find(row => row.companyId === companyId);
    if (selected) setCompany({ ...selected.company, role: selected.role });
  };

  if (!supabaseConfigured) return <><ViewportDiagnostics/><div className="auth-screen"><section className="auth-card"><div className="auth-brand"><span>BK</span><div><b>BYGGKALK</b><small>BYGGFÖRETAGETS VERKTYG</small></div></div><h1>Appen behöver konfigureras</h1><p>Lägg in Supabase-adressen och den publika nyckeln i filen <code>.env.local</code> innan appen startas.</p></section></div></>;
  if (authLoading) return <><ViewportDiagnostics/><div className="auth-screen"><div className="auth-loading">Startar Byggkalk…</div></div></>;

  if (session && authFlow === 'set-password') return <><ViewportDiagnostics/><div className="auth-screen"><section className="auth-card"><div className="auth-brand"><span>BK</span><div><b>BYGGKALK</b><small>BYGGFÖRETAGETS VERKTYG</small></div></div><h1>Välj lösenord</h1><p>Välj ett personligt lösenord för ditt ByggKalk-konto innan du börjar använda appen.</p><form className="auth-form" onSubmit={saveNewPassword}><label>Nytt lösenord<input type="password" autoComplete="new-password" minLength="8" value={newPassword} onChange={e=>setNewPassword(e.target.value)} required /></label><label>Upprepa lösenord<input type="password" autoComplete="new-password" minLength="8" value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)} required /></label><button className="auth-primary" disabled={busy}>{busy?'Sparar…':'Spara lösenord'}</button></form>{error&&<p className="auth-error">{error}</p>}</section></div></>;

  if (!session) return <><ViewportDiagnostics/><div className="auth-screen"><section className="auth-card">
    <div className="auth-brand"><span>BK</span><div><b>BYGGKALK</b><small>BYGGFÖRETAGETS VERKTYG</small></div></div>
    <h1>{mode === 'login' ? 'Logga in' : 'Skapa konto'}</h1>
    <p>{mode === 'login' ? 'Logga in för att komma åt företagets kalkyler och projekt.' : 'Skapa ett konto för att komma igång med Byggkalk.'}</p>
    <form onSubmit={mode === 'login' ? signIn : signUp} className="auth-form">
      {mode === 'signup' && <label>Namn<input value={fullName} onChange={e=>setFullName(e.target.value)} autoComplete="name" required /></label>}
      <label>E-post<input type="email" value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email" required /></label>
      <label>Lösenord<input type="password" value={password} onChange={e=>setPassword(e.target.value)} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength="8" required /></label>
      <button className="auth-primary" disabled={busy}>{mode === 'login' ? <><LogIn size={17}/> {busy ? 'Loggar in…' : 'Logga in'}</> : <><UserPlus size={17}/> {busy ? 'Skapar konto…' : 'Skapa konto'}</>}</button>
    </form>
    {authLinkError && <p className="auth-error" role="alert">{authLinkError}</p>}{error && <p className="auth-error">{error}</p>}{notice && <p className="auth-notice">{notice}</p>}
    {mode==='login'&&<button className="auth-link" onClick={requestPasswordReset} disabled={busy||!email.trim()}>Glömt lösenord? Skicka återställningslänk</button>}
    <button className="auth-link" onClick={()=>{setMode(mode==='login'?'signup':'login');setError('');setNotice('');}}>{mode==='login'?'Behöver du ett konto? Skapa konto':'Har du redan ett konto? Logga in'}</button>
  </section></div></>;

  if (companyLoading) return <><ViewportDiagnostics/><div className="auth-screen"><div className="auth-loading">Hämtar företag…</div></div></>;
  if (blockedCompany && !isSuperuser) return <><ViewportDiagnostics/><div className="auth-screen"><section className="auth-card"><div className="auth-brand"><span>BK</span><div><b>BYGGKALK</b><small>BYGGFÖRETAGETS VERKTYG</small></div></div><div className="auth-icon"><Building2/></div><h1>Företaget är tillfälligt spärrat</h1><p>Åtkomsten till {blockedCompany.name} är tillfälligt pausad. Företagets uppgifter och användarkonton finns kvar och blir tillgängliga igen när spärren hävs.</p>{blockedCompany.blocked_reason&&<p><b>Orsak:</b> {blockedCompany.blocked_reason}</p>}<button className="auth-primary" onClick={signOut}>Logga ut</button></section></div></>;
  if (memberships.length === 0) return <><ViewportDiagnostics/><div className="auth-screen"><section className="auth-card">
    <div className="auth-brand"><span>BK</span><div><b>BYGGKALK</b><small>BYGGFÖRETAGETS VERKTYG</small></div></div>
    <div className="auth-icon"><Building2/></div><h1>Skapa företagets arbetsyta</h1>
    <p>Projekt och kalkyler sparas i företagets gemensamma utrymme. Du blir företagets ägare och kan senare bjuda in medarbetare.</p>
    <form onSubmit={createCompany} className="auth-form"><label>Företagsnamn<input value={companyName} onChange={e=>setCompanyName(e.target.value)} minLength="2" maxLength="120" placeholder="Ex. Byggföretaget AB" required /></label><button className="auth-primary" disabled={busy}><Building2 size={17}/> {busy?'Skapar…':'Skapa företag'}</button></form>
    {error && <p className="auth-error">{error}</p>}<button className="auth-link" onClick={signOut}>Logga ut</button>
  </section></div></>;

  return <><ViewportDiagnostics/>{children({ company, session, memberships, onCompanyChange: changeCompany, onSignOut: signOut, onChangePassword: () => { setChangePasswordError(''); setChangePasswordNotice(''); setNewPassword(''); setConfirmPassword(''); setShowPasswordChange(true); } })}
    {showPasswordChange && <div className="modal-backdrop" onClick={closePasswordChange}><section className="auth-card" role="dialog" aria-modal="true" aria-labelledby="change-password-title" onClick={event => event.stopPropagation()}>
      <h1 id="change-password-title">Byt mitt lösenord</h1>
      <p>Välj ett nytt personligt lösenord. Minst 8 tecken.</p>
      <form className="auth-form" onSubmit={changeOwnPassword}>
        <label>Nytt lösenord<input type="password" autoComplete="new-password" minLength="8" value={newPassword} onChange={event => setNewPassword(event.target.value)} required /></label>
        <label>Upprepa nytt lösenord<input type="password" autoComplete="new-password" minLength="8" value={confirmPassword} onChange={event => setConfirmPassword(event.target.value)} required /></label>
        <button className="auth-primary" disabled={changePasswordBusy}>{changePasswordBusy ? 'Sparar…' : 'Spara nytt lösenord'}</button>
        <button type="button" className="auth-link" onClick={closePasswordChange} disabled={changePasswordBusy}>Avbryt</button>
      </form>
      {changePasswordError && <p className="auth-error">{changePasswordError}</p>}
      {changePasswordNotice && <p className="auth-notice">{changePasswordNotice}</p>}
    </section></div>}
  </> ;
}
