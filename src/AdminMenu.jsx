import React,{useEffect,useState} from 'react';
import {History,Activity,X,RefreshCw,Save,Building2} from 'lucide-react';
import {supabase} from './supabase.js';

const EMPTY={name:'',organization_number:'',street_address:'',postal_code:'',city:'',phone:'',email:''};
export default function AdminMenu({company,onClose,onOpenMembers}){
 const [rows,setRows]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState(''),[refresh,setRefresh]=useState(0);
 const [details,setDetails]=useState(EMPTY),[saving,setSaving]=useState(false),[profileMessage,setProfileMessage]=useState(''),[profileError,setProfileError]=useState('');
 const canEdit=['admin','owner'].includes(company?.role);
 useEffect(()=>{
  let active=true;
  const load=async()=>{
   if(!company?.id){setProfileError('Företagets ID saknas.');return;}
   const {data,error}=await supabase.from('companies').select('name,organization_number,street_address,postal_code,city,phone,email').eq('id',company.id).single();
   if(!active)return;
   if(error)setProfileError('Kunde inte hämta företagsuppgifterna: '+error.message);
   else setDetails({...EMPTY,...data});
  };
  load();return()=>{active=false};
 },[company?.id]);
 useEffect(()=>{
  let active=true;
  const load=async()=>{
   setLoading(true);setError('');
   const {data,error}=await supabase.from('app_release_notes').select('id,version,title,description,created_at').order('created_at',{ascending:false}).limit(50);
   if(!active)return;
   if(error){setError(error.message);setRows([]);}else setRows(data||[]);
   setLoading(false);
  };
  load();return()=>{active=false};
 },[refresh]);
 const saveProfile=async()=>{
  if(!company?.id)return;
  setSaving(true);setProfileMessage('');setProfileError('');
  const payload=Object.fromEntries(Object.entries(details).map(([k,v])=>[k,String(v||'').trim()]));
  if(payload.email&&!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(payload.email)){setProfileError('Kontrollera e-postadressen.');setSaving(false);return;}
  const {error}=await supabase.from('companies').update(payload).eq('id',company.id);
  if(error)setProfileError('Kunde inte spara företagsuppgifterna: '+error.message);
  else setProfileMessage('Företagsuppgifterna har sparats.');
  setSaving(false);
 };
 const field=(key,label)=> <label className="company-profile-field" key={key}>{label}<input value={details[key]||''} readOnly={!canEdit} onChange={e=>setDetails(v=>({...v,[key]:e.target.value}))}/></label>;
 return <div className="modal-backdrop" onClick={onClose}><section className="admin-modal" onClick={e=>e.stopPropagation()}>
  <header className="modal-head"><div><span className="eyebrow">ADMINISTRATION</span><h2>Adminmeny</h2></div><button className="icon-button" onClick={onClose}><X/></button></header>
  <section className="admin-status"><div className="admin-section-title"><Activity size={18}/><b>Företag och administration</b></div><p><strong>{company?.name || 'Företagets arbetsyta'}</strong></p><p>Hantera företagets uppgifter och användare samt följ utvecklingen av Byggkalk.</p><button type="button" className="secondary-btn" onClick={onOpenMembers}>Hantera medlemmar</button></section>
  <section className="company-profile-section">
   <div className="admin-section-title"><Building2 size={18}/><b>Företagsuppgifter</b></div>
   <div className="company-profile-grid">{field('name','Företagsnamn')}{field('organization_number','Organisationsnummer')}{field('street_address','Adress')}{field('postal_code','Postnummer')}{field('city','Ort')}{field('phone','Telefon')}{field('email','E-post')}</div>
   {profileError&&<p className="auth-error">{profileError}</p>}{profileMessage&&<p className="company-profile-success">{profileMessage}</p>}
   {canEdit&&<button type="button" className="primary-btn" onClick={saveProfile} disabled={saving}><Save size={16}/>{saving?'Sparar…':'Spara företagsuppgifter'}</button>}
   {!canEdit&&<p className="admin-help">Endast företagets administratör kan ändra uppgifterna.</p>}
  </section>
  <section className="admin-history">
   <div className="admin-section-title"><History size={18}/><b>Versionshistorik</b><button type="button" className="icon-button" onClick={()=>setRefresh(value=>value+1)} disabled={loading} title="Uppdatera versionshistoriken" aria-label="Uppdatera versionshistoriken"><RefreshCw size={16}/></button></div>
   {loading?<p>Hämtar versionshistorik…</p>:error?<p className="auth-error">Kunde inte hämta versionshistoriken: {error}</p>:rows.length?rows.map(row=><article className="release-row" key={row.id}><div><b>Version {row.version} · {row.title}</b><small>{row.created_at?new Date(row.created_at).toLocaleDateString('sv-SE'):'Datum saknas'}</small></div><p>{row.description||'Ingen beskrivning.'}</p></article>):<p>Det finns ännu inga publicerade versionsposter. Versionsposter publiceras av ByggKalks globala systemadministratör och visas sedan här.</p>}
  </section>
 </section></div>
}
