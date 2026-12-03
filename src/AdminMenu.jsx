import React,{useEffect,useState} from 'react';
import {History,Activity,Plus,X,RefreshCw} from 'lucide-react';
import {supabase} from './supabase.js';
import CompanyMembersPanel from './CompanyMembersPanel.jsx';
export default function AdminMenu({userId,company,onClose}){
 const [rows,setRows]=useState([]),[loading,setLoading]=useState(true),[version,setVersion]=useState(''),[title,setTitle]=useState(''),[description,setDescription]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState(''),[showMembers,setShowMembers]=useState(false);
 const load=async()=>{setLoading(true);const {data,error}=await supabase.from('app_release_notes').select('*').order('created_at',{ascending:false}).limit(50);if(error)setError(error.message);else setRows(data||[]);setLoading(false)};
 useEffect(()=>{load()},[]);
 const add=async e=>{e.preventDefault();setBusy(true);setError('');setNotice('');const {error}=await supabase.from('app_release_notes').insert({version:version.trim(),title:title.trim(),description:description.trim(),created_by:userId});if(error)setError(error.message);else{setVersion('');setTitle('');setDescription('');setNotice('Uppdateringen har lagts till.');await load()}setBusy(false)};
 return <div className="modal-backdrop" onClick={onClose}><section className="admin-modal" onClick={e=>e.stopPropagation()}>
  <header className="modal-head"><div><span className="eyebrow">ADMINISTRATION</span><h2>Adminmeny</h2></div><button className="icon-button" onClick={onClose}><X/></button></header>
  <section className="admin-status"><div className="admin-section-title"><Activity size={18}/><b>Företag och administration</b></div><p><strong>{company?.name || 'Företagets arbetsyta'}</strong></p><p>Hantera företagets användare och följ utvecklingen av Byggkalk.</p><button type="button" className="secondary-btn" onClick={()=>setShowMembers(true)}>Hantera medlemmar</button></section>
  <section className="admin-history"><div className="admin-section-title"><History size={18}/><b>Versionshistorik</b></div>{loading?<p>Hämtar historik…</p>:rows.length===0?<p>Inga uppdateringar registrerade ännu.</p>:rows.map(row=><article className="release-row" key={row.id}><div><b>Version {row.version} · {row.title}</b><small>{new Date(row.created_at).toLocaleDateString('sv-SE')}</small></div><p>{row.description}</p></article>)}</section>
  <form className="release-form" onSubmit={add}><h3><Plus size={17}/> Lägg till uppdatering</h3><div className="field-grid"><label>Version<input required value={version} onChange={e=>setVersion(e.target.value)} placeholder="Ex. 1.1.0"/></label><label>Rubrik<input required value={title} onChange={e=>setTitle(e.target.value)} placeholder="Vad har ändrats?"/></label></div><label>Beskrivning<textarea value={description} onChange={e=>setDescription(e.target.value)} placeholder="Nya funktioner, förbättringar eller rättningar…"/></label><button className="primary-btn" disabled={busy}>{busy?'Sparar…':'Spara i versionshistoriken'}</button></form>
  {error&&<p className="auth-error">{error}</p>}{notice&&<p className="auth-notice">{notice}</p>}{showMembers&&<CompanyMembersPanel company={company} onClose={()=>setShowMembers(false)}/>}
 </section></div>
}
