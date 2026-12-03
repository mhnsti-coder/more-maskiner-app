import React,{useEffect,useState} from 'react';
import {History,Activity,X} from 'lucide-react';
import {supabase} from './supabase.js';

export default function AdminMenu({company,onClose,onOpenMembers}){
 const [rows,setRows]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState('');
 useEffect(()=>{
  let active=true;
  const load=async()=>{
   setLoading(true);
   const {data,error}=await supabase.from('app_release_notes').select('id,version,title,description,created_at').order('created_at',{ascending:false}).limit(50);
   if(!active)return;
   if(error)setError(error.message);
   else setRows(data||[]);
   setLoading(false);
  };
  load();
  return()=>{active=false};
 },[]);
 return <div className="modal-backdrop" onClick={onClose}><section className="admin-modal" onClick={e=>e.stopPropagation()}>
  <header className="modal-head"><div><span className="eyebrow">ADMINISTRATION</span><h2>Adminmeny</h2></div><button className="icon-button" onClick={onClose}><X/></button></header>
  <section className="admin-status"><div className="admin-section-title"><Activity size={18}/><b>Företag och administration</b></div><p><strong>{company?.name || 'Företagets arbetsyta'}</strong></p><p>Hantera företagets användare och följ utvecklingen av Byggkalk.</p><button type="button" className="secondary-btn" onClick={onOpenMembers}>Hantera medlemmar</button></section>
  <section className="admin-history"><div className="admin-section-title"><History size={18}/><b>Versionshistorik</b></div>
   {loading?<p>Hämtar versionshistorik…</p>:rows.length?rows.map(row=><article className="release-row" key={row.id}><div><b>Version {row.version} · {row.title}</b><small>{row.created_at?new Date(row.created_at).toLocaleDateString('sv-SE'):'Datum saknas'}</small></div><p>{row.description}</p></article>):<p>Det finns ännu inga publicerade versionsposter.</p>}
  </section>
  {error&&<p className="auth-error">Kunde inte hämta versionshistoriken: {error}</p>}
 </section></div>
}
