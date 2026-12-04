import React,{useEffect,useState} from 'react';
import {History,Activity,X,RefreshCw,Building2,Save} from 'lucide-react';
import {supabase} from './supabase.js';

const emptyProfile={name:'',organization_number:'',street_address:'',postal_code:'',city:'',phone:'',email:''};
export default function AdminMenu({company,onClose,onOpenMembers}){
 const [rows,setRows]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState(''),[refresh,setRefresh]=useState(0);
 const [profile,setProfile]=useState(emptyProfile),[profileLoading,setProfileLoading]=useState(true),[saving,setSaving]=useState(false),[profileMessage,setProfileMessage]=useState('');
 const canEdit=['admin','owner'].includes(company?.role);
 useEffect(()=>{
  let active=true;
  const load=async()=>{
   setProfileLoading(true);
   const {data,error}=await supabase.from('companies').select('name,organization_number,street_address,postal_code,city,phone,email').eq('id',company.id).single();
   if(!active)return;
   if(error)setProfileMessage('Kunde inte läsa företagsuppgifterna: '+error.message);
   else setProfile({...emptyProfile,...data});
   setProfileLoading(false);
  };
  load();return()=>{active=false};
 },[company.id]);
 const saveProfile=async e=>{
  e.preventDefault();setSaving(true);setProfileMessage('');
  const {error}=await supabase.from('companies').update({
   name:profile.name.trim(),organization_number:profile.organization_number.trim(),street_address:profile.street_address.trim(),
   postal_code:profile.postal_code.trim(),city:profile.city.trim(),phone:profile.phone.trim(),email:profile.email.trim()
  }).eq('id',company.id);
  if(error)setProfileMessage('Kunde inte spara: '+error.message);
  else setProfileMessage('Företagsuppgifterna har sparats.');
  setSaving(false);
 };
 useEffect(()=>{
  let active=true;
  const load=async()=>{
   setLoading(true);setError('');
   const {data,error}=await supabase.from('app_release_notes').select('id,version,title,description,created_at').order('created_at',{ascending:false}).limit(50);
   if(!active)return;
   if(error){setError(error.message);setRows([]);}
   else setRows(data||[]);
   setLoading(false);
  };
  load();return()=>{active=false};
 },[refresh]);
 const field=(key,label,type='text')=><label>{label}<input type={type} value={profile[key]||''} disabled={!canEdit||profileLoading} onChange={e=>setProfile(p=>({...p,[key]:e.target.value}))}/></label>;
 return <div className="modal-backdrop" onClick={onClose}><section className="admin-modal" onClick={e=>e.stopPropagation()}>
  <header className="modal-head"><div><span className="eyebrow">ADMINISTRATION</span><h2>Adminmeny</h2></div><button className="icon-button" onClick={onClose}><X/></button></header>
  <section className="admin-status"><div className="admin-section-title"><Activity size={18}/><b>Företag och administration</b></div><p><strong>{company?.name || 'Företagets arbetsyta'}</strong></p><p>Hantera företagets användare och följ utvecklingen av Byggkalk.</p><button type="button" className="secondary-btn" onClick={onOpenMembers}>Hantera medlemmar</button></section>
  <section className="admin-status">
   <div className="admin-section-title"><Building2 size={18}/><b>Företagsuppgifter</b></div>
   {profileLoading?<p>Hämtar företagsuppgifter…</p>:<form className="company-profile-form" onSubmit={saveProfile}>
    {field('name','Företagsnamn')}
    {field('organization_number','Organisationsnummer')}
    {field('street_address','Adress')}
    <div className="field-grid">{field('postal_code','Postnummer')}{field('city','Ort')}</div>
    <div className="field-grid">{field('phone','Telefon','tel')}{field('email','E-post','email')}</div>
    {canEdit&&<button type="submit" className="secondary-btn" disabled={saving}><Save size={16}/>{saving?'Sparar…':'Spara företagsuppgifter'}</button>}
    {profileMessage&&<p role="status">{profileMessage}</p>}
   </form>}
  </section>
  <section className="admin-history">
   <div className="admin-section-title"><History size={18}/><b>Versionshistorik</b><button type="button" className="icon-button" onClick={()=>setRefresh(value=>value+1)} disabled={loading} title="Uppdatera versionshistoriken" aria-label="Uppdatera versionshistoriken"><RefreshCw size={16}/></button></div>
   {loading?<p>Hämtar versionshistorik…</p>:error?<p className="auth-error">Kunde inte hämta versionshistoriken: {error}</p>:rows.length?rows.map(row=><article className="release-row" key={row.id}><div><b>Version {row.version} · {row.title}</b><small>{row.created_at?new Date(row.created_at).toLocaleDateString('sv-SE'):'Datum saknas'}</small></div><p>{row.description||'Ingen beskrivning.'}</p></article>):<p>Det finns ännu inga publicerade versionsposter. Versionsposter publiceras av ByggKalks globala systemadministratör och visas sedan här.</p>}
  </section>
 </section></div>
}
