import React, { useEffect, useState } from 'react';
import { Mail, Phone, User, X } from 'lucide-react';
import { supabase } from './supabase.js';

export default function ProfilePanel({ company, onClose }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    let alive = true;
    const load = async () => {
      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (!alive) return;
      const user = authData?.user;
      if (authError || !user) {
        setError('Kunde inte hämta dina kontouppgifter.');
        setLoading(false);
        return;
      }
      const metadata = user.user_metadata || {};
      let displayName = typeof metadata.full_name === 'string' ? metadata.full_name.trim() : '';
      if (!displayName) {
        const { data: membership } = await supabase.from('company_members')
          .select('full_name').eq('company_id', company.id).eq('user_id', user.id).maybeSingle();
        displayName = membership?.full_name?.trim() || '';
      }
      if (!alive) return;
      setName(displayName || 'Inget namn registrerat');
      setEmail(user.email || '');
      setPhone(typeof metadata.phone === 'string' ? metadata.phone : '');
      setLoading(false);
    };
    load();
    return () => { alive = false; };
  }, [company.id]);

  const save = async event => {
    event.preventDefault();
    const nextPhone = phone.trim();
    if (nextPhone.length > 40 || (nextPhone && !/^[+0-9() .-]+$/.test(nextPhone))) {
      setError('Ange ett giltigt telefonnummer på högst 40 tecken.');
      return;
    }
    setSaving(true); setError(''); setMessage('');
    const { data, error: invokeError } = await supabase.functions.invoke('company-list-members', {
      body: { action: 'update_my_phone', companyId: company.id, phone: nextPhone },
    });
    if (invokeError || data?.error) {
      setError(data?.error || invokeError?.message || 'Telefonnumret kunde inte sparas.');
    } else {
      setPhone(data.phone || '');
      setMessage('Ditt telefonnummer har sparats.');
    }
    setSaving(false);
  };

  return <div className="modal-backdrop" onClick={onClose}>
    <section className="saved-modal" role="dialog" aria-modal="true" aria-labelledby="profile-title" onClick={event => event.stopPropagation()}>
      <div className="modal-head">
        <div><span className="eyebrow">MITT KONTO</span><h2 id="profile-title"><User size={20}/> Min profil</h2><p>{company.name}</p></div>
        <button type="button" className="icon-button" onClick={onClose} aria-label="Stäng"><X/></button>
      </div>
      {loading ? <p>Hämtar dina uppgifter…</p> : <form onSubmit={save} className="profile-form">
        <label>Namn<div className="profile-readonly"><User size={16}/>{name}</div></label>
        <label>E-postadress<div className="profile-readonly"><Mail size={16}/>{email || 'Ingen e-postadress registrerad'}</div></label>
        <label htmlFor="profile-phone">Telefonnummer<div className="profile-phone-field"><Phone size={16}/><input id="profile-phone" type="tel" autoComplete="tel" maxLength="40" value={phone} onChange={event => setPhone(event.target.value)} placeholder="+46 …"/></div></label>
        <p className="profile-note">Namnet och e-postadressen visas här som kontouppgifter. Du kan själv lägga till eller ändra ditt telefonnummer.</p>
        {error && <p className="status-message" role="alert">{error}</p>}
        {message && <p className="status-message success" role="status">{message}</p>}
        <div className="create-project-modal-actions"><button type="button" className="secondary-btn" onClick={onClose}>Stäng</button><button type="submit" className="primary-btn" disabled={saving}>{saving ? 'Sparar…' : 'Spara telefonnummer'}</button></div>
      </form>}
    </section>
  </div>;
}
