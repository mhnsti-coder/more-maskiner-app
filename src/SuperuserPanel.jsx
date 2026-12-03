import React,{useEffect,useMemo,useState} from 'react';
import {Search,UserPlus,RefreshCw,Shield,Building2,X,Power,Link2} from 'lucide-react';
import {supabase} from './supabase.js';

const roleLabel={owner:'Företagsägare',admin:'Administratör',member:'Medarbetare'};
export default function SuperuserPanel({onClose}){
 const [users,setUsers]=useState([]),[companies,setCompanies]=useState([]),[query,setQuery]=useState('');
 const [email,setEmail]=useState(''),[fullName,setFullName]=useState('');
 const [busy,setBusy]=useState(false),[loading,setLoading]=useState(true),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const [companyChoice,setCompanyChoice]=useState(''),[roleChoice,setRoleChoice]=useState('member');
 const [selected,setSelected]=useState('');
 const invoke=async(action,values={})=>{
  const {data,error}=await supabase.functions.invoke('superuser-admin',{body:{action,...values}});
  if(error||data?.error)throw new Error(data?.error||error?.message||'Åtgärden misslyckades.');
  return data;
 };
 const load=async()=>{
  setLoading(true);setError('');
  try{const [data,companyData]=await Promise.all([invoke('list_users'),invoke('list_companies')]);setUsers(data.users||[]);setCompanies(companyData.companies||[]);}
  catch(e){setError(e.message);}
  setLoading(false);
 };
 useEffect(()=>{load();},[]);
 const filtered=useMemo(()=>users.filter(u=>(u.email||'').toLowerCase().includes(query.toLowerCase())||(u.full_name||'').toLowerCase().includes(query.toLowerCase())),[users,query]);
 const act=async(action,values,success)=>{
  setBusy(true);setError('');setNotice('');
  try{await invoke(action,values);setNotice(success);await load();}
  catch(e){setError(e.message);}
  setBusy(false);
 };
 const invite=async e=>{e.preventDefault();await act('invite_user',{email:email.trim(),fullName:fullName.trim()},'Inbjudan skickad.');setEmail('');setFullName('');};
 const addMembership=async e=>{e.preventDefault();if(!selected||!companyChoice)return;await act('set_membership',{userId:selected,companyId:companyChoice,role:roleChoice},'Företagskopplingen har sparats.');};
 const toggle=async user=>{const banned=Boolean(user.banned_until&&new Date(user.banned_until)>new Date());await act('set_ban',{userId:user.id,ban:!banned},banned?'Kontot har aktiverats.':'Kontot har inaktiverats.');};
 return <div className="modal-backdrop" onClick={onClose}><section className="admin-modal superuser-modal" onClick={e=>e.stopPropagation()}>
  <header className="modal-head"><div><span className="eyebrow">GLOBAL SYSTEMADMINISTRATION</span><h2><Shield size={20}/> Superuser</h2><p>Hantera konton och företagskopplingar i hela ByggKalk.</p></div><button className="icon-button" onClick={onClose}><X/></button></header>
  <section className="admin-status"><div className="admin-section-title"><UserPlus size={18}/><b>Bjud in nytt konto</b></div><form className="member-invite-form" onSubmit={invite}><label>Namn<input value={fullName} onChange={e=>setFullName(e.target.value)} maxLength="120" placeholder="För- och efternamn"/></label><label>E-post<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="namn@foretag.se"/></label><button className="auth-primary" disabled={busy||!email.trim()}><UserPlus size={16}/> Skicka inbjudan</button></form></section>
  <section className="admin-history"><div className="admin-section-title"><Building2 size={18}/><b>Alla användarkonton ({users.length})</b><button className="icon-button" onClick={load} disabled={loading||busy} title="Uppdatera"><RefreshCw size={16}/></button></div>
   <div className="search-box"><Search size={16}/><input placeholder="Sök på namn eller e-post" value={query} onChange={e=>setQuery(e.target.value)}/></div>
   {loading?<p>Hämtar konton…</p>:filtered.length===0?<p>Inga konton matchar sökningen.</p>:filtered.map(user=>{const banned=Boolean(user.banned_until&&new Date(user.banned_until)>new Date());return <article className="release-row" key={user.id}><div className="superuser-user-head"><div><b>{user.full_name||user.email||user.id}</b><small>{user.email} · {banned?'Inaktiverat':'Aktivt'}</small></div><button className="secondary-btn" disabled={busy||user.is_superuser} onClick={()=>toggle(user)}><Power size={14}/>{banned?'Aktivera':'Inaktivera'}</button></div>
    <p>{(user.memberships||[]).length?user.memberships.map(m=><span className="superuser-membership" key={m.company_id}>{m.company_name||m.company_id} · {roleLabel[m.role]||m.role}</span>):'Ingen företagskoppling'}</p>
    <button className="secondary-btn" disabled={busy} onClick={()=>{setSelected(user.id);setCompanyChoice('');setRoleChoice('member')}}>Hantera företagskoppling</button>
    {selected===user.id&&<form className="member-invite-form" onSubmit={addMembership}><label>Företag<select required value={companyChoice} onChange={e=>setCompanyChoice(e.target.value)}><option value="">Välj företag</option>{companies.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label><label>Roll<select value={roleChoice} onChange={e=>setRoleChoice(e.target.value)}><option value="member">Medarbetare</option><option value="admin">Administratör</option><option value="owner">Företagsägare</option></select></label><button className="auth-primary" disabled={busy||!companyChoice}><Link2 size={15}/> Spara koppling</button></form>}
   </article>})}
  </section>
  {error&&<p className="auth-error">{error}</p>}{notice&&<p className="auth-notice">{notice}</p>}
  <p className="members-note">Superuser är en separat global behörighet. Företagsroller kan inte ge eller ta bort superuser-status. Kontoborttagning är avsiktligt inte aktiverad i denna första panel.</p>
 </section></div>;
}
