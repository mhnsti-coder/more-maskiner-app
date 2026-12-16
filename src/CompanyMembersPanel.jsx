import React, { useEffect, useState } from 'react';
import { Mail, UserPlus, Users, X, Trash2, KeyRound } from 'lucide-react';
import { supabase } from './supabase.js';
import { isGlobalSuperuserUser } from './superuserDisplay.js';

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
  const [phone, setPhone] = useState('');
  const [editingPhoneMemberId, setEditingPhoneMemberId] = useState('');
  const [phoneDraft, setPhoneDraft] = useState('');
  const [role, setRole] = useState('member');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [actionBusy, setActionBusy] = useState('');
  const [editingMemberId, setEditingMemberId] = useState('');
  const [nameDraft, setNameDraft] = useState('');

  const loadMembers = async () => {
    setLoading(true);
    const { data, error: memberError } = await supabase.functions.invoke('company-list-members', {
      body: { companyId: company.id },
    });
    if (memberError || data?.error) {
      // Keep the member list usable in Preview before the new server function is deployed.
      const { data: fallbackRows, error: fallbackError } = await supabase.from('company_members')
        .select('user_id, role, created_at, full_name').eq('company_id', company.id).order('created_at');
      if (fallbackError) {
        setError('Kunde inte hämta medlemmar: ' + fallbackError.message);
        setMembers([]); setLoading(false); return;
      }
      const { data: authData } = await supabase.auth.getUser();
      const currentUser = authData?.user;
      setMembers((fallbackRows || []).filter(row => !isGlobalSuperuserUser(row.user_id)).map(row => {
        const ownAccount = row.user_id === currentUser?.id;
        const metadata = currentUser?.user_metadata || {};
        const metadataName = typeof metadata.full_name === 'string' ? metadata.full_name.trim() : '';
        const firstName = typeof metadata.first_name === 'string'
          ? metadata.first_name.trim()
          : typeof metadata.given_name === 'string'
            ? metadata.given_name.trim()
            : typeof metadata.firstName === 'string'
              ? metadata.firstName.trim()
              : '';
        const lastName = typeof metadata.last_name === 'string'
          ? metadata.last_name.trim()
          : typeof metadata.family_name === 'string'
            ? metadata.family_name.trim()
            : typeof metadata.lastName === 'string'
              ? metadata.lastName.trim()
              : '';
        const composedName = [firstName, lastName].filter(Boolean).join(' ');
        const ownEmail = ownAccount && typeof currentUser?.email === 'string' ? currentUser.email.trim() : '';
        const fullName = row.full_name?.trim() || (ownAccount ? metadataName || composedName || firstName || ownEmail : '') || 'Användare';
        return { ...row, fullName };
      }));
      setLoading(false); return;
    }
    setMembers((data?.members || []).filter(row => !isGlobalSuperuserUser(row.user_id)).map(row => ({
      ...row,
      fullName: row.display_name?.trim() || row.full_name?.trim() || row.email?.trim() || 'Användare',
      phone: typeof row.phone === 'string' ? row.phone : '',
    })));
    setLoading(false);
  };

  useEffect(() => { loadMembers(); }, [company.id]);

  const canManageTarget = member => member.role !== 'owner' && (company.role === 'owner' || (company.role === 'admin' && member.role === 'member'));

  const startNameEdit = member => { if (!canManageTarget(member)) return; setEditingMemberId(member.user_id); setNameDraft(member.full_name || member.fullName); setError(''); setMessage(''); };

  const saveMemberName = async member => {
    const nextName = nameDraft.trim();
    if (!canManageTarget(member) || !nextName || nextName.length > 120) return;
    setActionBusy(member.user_id); setError(''); setMessage('');
    const { error: updateError } = await supabase.from('company_members')
      .update({ full_name: nextName }).eq('company_id', company.id).eq('user_id', member.user_id);
    if (updateError) setError('Namnet kunde inte uppdateras: ' + updateError.message);
    else { setMessage('Namnet har uppdaterats.'); setEditingMemberId(''); await loadMembers(); }
    setActionBusy('');
  };

  const startPhoneEdit = member => {
    if (!canManageTarget(member)) return;
    setEditingPhoneMemberId(member.user_id);
    setPhoneDraft(member.phone || '');
    setError(''); setMessage('');
  };

  const saveMemberPhone = async member => {
    const nextPhone = phoneDraft.trim();
    if (!canManageTarget(member) || nextPhone.length > 40 || (nextPhone && !/^[+0-9() .-]+$/.test(nextPhone))) return;
    setActionBusy(member.user_id); setError(''); setMessage('');
    const { data, error: updateError } = await supabase.functions.invoke('company-list-members', {
      body: { action: 'update_phone', companyId: company.id, userId: member.user_id, phone: nextPhone },
    });
    if (updateError || data?.error) setError(data?.error || await functionErrorMessage(updateError, 'Telefonnumret kunde inte uppdateras.'));
    else { setMessage('Telefonnumret har uppdaterats.'); setEditingPhoneMemberId(''); await loadMembers(); }
    setActionBusy('');
  };

  const updateRole = async (member, nextRole) => {
    if (!canManageTarget(member) || !['member','admin'].includes(nextRole) || (company.role === 'admin' && nextRole !== 'admin')) return;
    setActionBusy(member.user_id); setError(''); setMessage('');
    const { error: updateError } = await supabase.from('company_members')
      .update({ role: nextRole }).eq('company_id', company.id).eq('user_id', member.user_id);
    if (updateError) setError('Behörigheten kunde inte ändras: ' + updateError.message);
    else { setMessage('Behörigheten för ' + member.fullName + ' har ändrats.'); await loadMembers(); }
    setActionBusy('');
  };

  const sendPasswordReset = async member => {
    if (!canManageTarget(member) || actionBusy) return;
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
    const canRemove = canManageTarget(member);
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
      body: { companyId: company.id, email: email.trim(), fullName: fullName.trim(), phone: phone.trim(), role },
    });
    if (inviteError || data?.error) setError(data?.error || await functionErrorMessage(inviteError, 'Inbjudan kunde inte skickas.'));
    else {
      setMessage(data.alreadyMember
        ? `${data.email} finns redan med i företaget. Ingen ny åtgärd behövdes.`
        : data.invited
          ? `Inbjudan har skickats till ${data.email}. Personen behöver öppna mejlet för att ansluta.`
          : `${data.email} har redan ett ByggKalk-konto och har lagts till direkt i företaget. Inget inbjudningsmejl behövdes.`);
      setEmail(''); setFullName(''); setPhone(''); setRole('member'); await loadMembers();
    }
    setBusy(false);
  };

  return <div className="modal-backdrop" onClick={onClose}>
    <section className="members-modal" onClick={event => event.stopPropagation()}>
      <div className="modal-head"><div><span className="eyebrow">FÖRETAG</span><h2><Users size={20}/> Medlemmar</h2><p>{company.name}</p></div><button className="icon-button" onClick={onClose}><X/></button></div>
      <section className="members-list"><h3>Företagets användare</h3>
        {loading ? <p className="muted">Hämtar medlemmar…</p> : members.length === 0
          ? <div className="members-empty-state"><b>Inga medarbetare ännu</b><p>När medarbetare har bjudits in kan du hantera dem här.</p><div className="members-capabilities"><button type="button" disabled title="Blir tillgängligt när det finns medarbetare">Ändra namn</button><button type="button" disabled title="Blir tillgängligt när det finns medarbetare">Ändra behörighet</button><button type="button" disabled title="Blir tillgängligt när det finns medarbetare">Återställ lösenord</button><button type="button" disabled title="Blir tillgängligt när det finns medarbetare">Ta bort medarbetare</button></div></div>
          : <>{members.map(member => {
          const canManage = canManageTarget(member);
          return <div className="member-row" key={member.user_id}>
            <span className="member-avatar">{member.fullName.slice(0,1).toUpperCase()}</span>
            <div className="member-row-info">
              {editingMemberId === member.user_id
                ? <div className="member-name-edit"><input aria-label={'Namn för ' + member.fullName} value={nameDraft} maxLength="120" onChange={event => setNameDraft(event.target.value)} /><button type="button" className="secondary-btn" disabled={!!actionBusy || !nameDraft.trim()} onClick={() => saveMemberName(member)}>Spara</button><button type="button" className="icon-button" disabled={!!actionBusy} onClick={() => setEditingMemberId('')} aria-label="Avbryt namnändring"><X size={15}/></button></div>
                : <b>{member.fullName}</b>}
              <small>{roleLabel(member.role)}</small>
              {editingPhoneMemberId === member.user_id
                ? <div className="member-name-edit"><input type="tel" aria-label={'Telefonnummer för ' + member.fullName} value={phoneDraft} maxLength="40" onChange={event => setPhoneDraft(event.target.value)} placeholder="Telefonnummer"/><button type="button" className="secondary-btn" disabled={!!actionBusy} onClick={() => saveMemberPhone(member)}>Spara</button><button type="button" className="icon-button" disabled={!!actionBusy} onClick={() => setEditingPhoneMemberId('')} aria-label="Avbryt telefonändring"><X size={15}/></button></div>
                : <small>{member.phone ? <a href={'tel:' + member.phone}>{member.phone}</a> : 'Inget telefonnummer'}</small>}
            </div>
            <div className="member-row-actions">
              {canManage && <button type="button" className="member-reset-button" title={'Skicka lösenordsåterställning till ' + member.fullName} aria-label={'Skicka lösenordsåterställning till ' + member.fullName} disabled={!!actionBusy} onClick={() => sendPasswordReset(member)}><KeyRound size={15}/><span>{actionBusy === member.user_id ? 'Skickar…' : 'Återställ lösenord'}</span></button>}
              {canManage && editingMemberId !== member.user_id && <button type="button" className="member-reset-button" disabled={!!actionBusy} onClick={() => startNameEdit(member)}>Ändra namn</button>}
              {canManage && editingPhoneMemberId !== member.user_id && <button type="button" className="member-reset-button" disabled={!!actionBusy} onClick={() => startPhoneEdit(member)}>Ändra telefon</button>}
              {canManage && (company.role === 'owner' || member.role === 'member') && <select aria-label={'Behörighet för ' + member.fullName} value={member.role} disabled={!!actionBusy} onChange={event => updateRole(member,event.target.value)}><option value="member">Medarbetare</option><option value="admin">Administratör</option></select>}
              {canManage && <button type="button" className="icon-button danger" title={'Ta bort ' + member.fullName} aria-label={'Ta bort ' + member.fullName} disabled={!!actionBusy} onClick={() => removeMember(member)}><Trash2 size={16}/></button>}
            </div>
          </div>;
        })}{!members.some(canManageTarget) && <div className="members-empty-state"><b>Inga medarbetare att administrera ännu</b><p>Ditt eget administratörskonto kan inte ändras eller tas bort här. När det finns medarbetare blir åtgärderna tillgängliga.</p><div className="members-capabilities"><button type="button" disabled title="Blir tillgängligt när det finns medarbetare">Ändra namn</button><button type="button" disabled title="Blir tillgängligt när det finns medarbetare">Ändra behörighet</button><button type="button" disabled title="Blir tillgängligt när det finns medarbetare">Återställ lösenord</button><button type="button" disabled title="Blir tillgängligt när det finns medarbetare">Ta bort medarbetare</button></div></div>}</>}
      </section>
      {['owner','admin'].includes(company.role)&&<><form className="member-invite-form" onSubmit={invite}>
        <h3><UserPlus size={18}/> Bjud in medarbetare</h3>
        <label>Namn<input value={fullName} onChange={event => setFullName(event.target.value)} maxLength="120" placeholder="För- och efternamn" /></label>
        <label>Telefonnummer (frivilligt)<input type="tel" value={phone} onChange={event => setPhone(event.target.value)} maxLength="40" placeholder="+46 …" /></label>
        <label>E-post<input type="email" value={email} onChange={event => setEmail(event.target.value)} required placeholder="namn@foretag.se" /></label>
        {company.role === 'owner' && <label>Behörighet<select value={role} onChange={event => setRole(event.target.value)}><option value="member">Medarbetare</option><option value="admin">Administratör</option></select></label>}
        <button className="auth-primary" disabled={busy}><Mail size={16}/> {busy ? 'Skickar…' : 'Bjud in'}</button>
      </form></>}
      {error && <p className="auth-error">{error}</p>}{message && <p className="auth-notice">{message}</p>}
      <p className="members-note">Nya användare får en inbjudan via e-post. Den som redan har ett ByggKalk-konto läggs till direkt och får inget nytt inbjudningsmejl. Företagsadministratörer kan hantera medarbetare, medan endast ägaren kan ändra eller ta bort administratörer.</p>
    </section>
  </div>;
}
