import React, { useEffect, useState } from 'react';
import { Mail, UserPlus, Users, X, Trash2, KeyRound } from 'lucide-react';
import { supabase } from './supabase.js';

const roleLabel = role => ({ owner: 'Ägare', admin: 'Administratör', member: 'Medarbetare' }[role] || 'Medarbetare');

const functionErrorMessage = async (functionError, fallback) => {
  try {
    const response = functionError?.context;
    const payload = response?.clone ? await response.clone().json() : null;
    if (typeof payload?.error === 'string' && payload.error.trim()) return payload.error;
  } catch { /* Use the SDK message when the response body is unavailable. */ }
  return functionError?.message || fallback;
};

export default function CompanyMembersPanel({ company, onClose }) {
  const [members, setMembers] = useState([]);
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState('member');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [actionBusy, setActionBusy] = useState('');

  const loadMembers = async () => {
    setLoading(true);
    const { data, error: memberError } = await supabase.from('company_members')
      .select('user_id, role, created_at, full_name').eq('company_id', company.id).order('created_at');
    if (memberError) {
      setError('Kunde inte hämta medlemmar: ' + memberError.message);
      setMembers([]); setLoading(false); return;
    }
    setMembers((data || []).map(row => ({
      ...row,
      fullName: row.full_name?.trim() || `Medlem ${row.user_id.slice(0, 8)}`,
    })));
    setLoading(false);
  };

  useEffect(() => { loadMembers(); }, [company.id]);

  const updateRole = async (member, nextRole) => {
    if (company.role !== 'owner' || !['member','admin'].includes(nextRole) || member.role === 'owner') return;
    setActionBusy(member.user_id); setError(''); setMessage('');
    const { error: updateError } = await supabase.from('company_members')
      .update({ role: nextRole }).eq('company_id', company.id).eq('user_id', member.user_id);
    if (updateError) setError('Behörigheten kunde inte ändras: ' + updateError.message);
    else { setMessage('Behörigheten för ' + member.fullName + ' har ändrats.'); await loadMembers(); }
    setActionBusy('');
  };

  const sendPasswordReset = async member => {
    if (!['owner', 'admin'].includes(company.role) || actionBusy) return;
    if (!window.confirm('Skicka en lösenordsåterställningslänk till ' + member.fullName + '?')) return;
    setActionBusy(member.user_id); setError(''); setMessage('');
    const { data, error: resetError } = await supabase.functions.invoke('company-member-password-reset', {
      body: { companyId: company.id, userId: member.user_id },
    });
    if (resetError || data?.error || !data?.success) {
      setError(data?.error || await functionErrorMessage(resetError, 'Återställningsmejlet kunde inte skickas.'));
    } else {
      setMessage('Återställningslänk har skickats till ' + member.fullName + '.');
    }
    setActionBusy('');
  };

  const removeMember = async member => {
    const canRemove = member.role !== 'owner' && (company.role === 'owner' || member.role === 'member');
    if (!canRemove || !window.confirm('Vill du ta bort ' + member.fullName + ' från företaget?')) return;
    setActionBusy(member.user_id); setError(''); setMessage('');
    const { error: removeError } = await supabase.from('company_members').delete()
      .eq('company_id', company.id).eq('user_id', member.user_id);
    if (removeError) setError('Medlemmen kunde inte tas bort: ' + removeError.message);
    else { setMessage(member.fullName + ' har tagits bort från företaget.'); await loadMembers(); }
    setActionBusy('');
  };

  const invite = async event => {
    event.preventDefault(); setBusy(true); setError(''); setMessage('');
    const { data, error: inviteError } = await supabase.functions.invoke('company-invite-member', {
      body: { companyId: company.id, email: email.trim(), fullName: fullName.trim(), role },
    });
    if (inviteError || data?.error) setError(data?.error || await functionErrorMessage(inviteError, 'Inbjudan kunde inte skickas.'));
    else {
      setMessage(data.alreadyMember
        ? `${data.email} finns redan med i företaget. Ingen ny åtgärd behövdes.`
        : data.invited
          ? `Inbjudan har skickats till ${data.email}. Personen behöver öppna mejlet för att ansluta.`
          : `${data.email} har redan ett ByggKalk-konto och har lagts till direkt i företaget. Inget inbjudningsmejl behövdes.`);
      setEmail(''); setFullName(''); setRole('member'); await loadMembers();
    }
    setBusy(false);
  };

  return <div className="modal-backdrop" onClick={onClose}>
    <section className="members-modal" onClick={event => event.stopPropagation()}>
      <div className="modal-head"><div><span className="eyebrow">FÖRETAG</span><h2><Users size={20}/> Medlemmar</h2><p>{company.name}</p></div><button className="icon-button" onClick={onClose}><X/></button></div>
      <section className="members-list"><h3>Företagets användare</h3>
        {loading ? <p className="muted">Hämtar medlemmar…</p> : members.map(member => <div className="member-row" key={member.user_id}><span className="member-avatar">{member.fullName.slice(0,1).toUpperCase()}</span><div className="member-row-info"><b>{member.fullName}</b><small>{roleLabel(member.role)}</small></div><div className="member-row-actions">{['owner','admin'].includes(company.role) && <button type="button" className="member-reset-button" title={'Skicka lösenordsåterställning till ' + member.fullName} aria-label={'Skicka lösenordsåterställning till ' + member.fullName} disabled={!!actionBusy} onClick={() => sendPasswordReset(member)}><KeyRound size={15}/><span>{actionBusy === member.user_id ? 'Skickar…' : 'Återställ lösenord'}</span></button>}{company.role === 'owner' && member.role !== 'owner' && <select aria-label={'Behörighet för ' + member.fullName} value={member.role} disabled={!!actionBusy} onChange={event => updateRole(member,event.target.value)}><option value="member">Medarbetare</option><option value="admin">Administratör</option></select>}{member.role !== 'owner' && (company.role === 'owner' || member.role === 'member') && <button type="button" className="icon-button danger" title={'Ta bort ' + member.fullName} aria-label={'Ta bort ' + member.fullName} disabled={!!actionBusy} onClick={() => removeMember(member)}><Trash2 size={16}/></button>}</div></div>)}
      </section>
      {['owner','admin'].includes(company.role)&&<><form className="member-invite-form" onSubmit={invite}>
        <h3><UserPlus size={18}/> Bjud in medarbetare</h3>
        <label>Namn<input value={fullName} onChange={event => setFullName(event.target.value)} maxLength="120" placeholder="För- och efternamn" /></label>
        <label>E-post<input type="email" value={email} onChange={event => setEmail(event.target.value)} required placeholder="namn@foretag.se" /></label>
        {company.role === 'owner' && <label>Behörighet<select value={role} onChange={event => setRole(event.target.value)}><option value="member">Medarbetare</option><option value="admin">Administratör</option></select></label>}
        <button className="auth-primary" disabled={busy}><Mail size={16}/> {busy ? 'Skickar…' : 'Bjud in'}</button>
      </form></>}
      {error && <p className="auth-error">{error}</p>}{message && <p className="auth-notice">{message}</p>}
      <p className="members-note">Nya användare får en inbjudan via e-post. Den som redan har ett ByggKalk-konto läggs till direkt och får inget nytt inbjudningsmejl.</p>
    </section>
  </div>;
}
