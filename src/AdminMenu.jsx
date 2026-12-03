import React,{useEffect,useState} from 'react';
import {History,Activity,X} from 'lucide-react';
import {supabase} from './supabase.js';

const CURRENT_RELEASE = {
 version: '0.9.3',
 date: '2026-12-03',
 title: 'iOS PWA: justerad dokumenthöjd och ikonlänk',
 description: 'Dokumentets scrollstruktur har justerats för iOS-hemskärmsappen genom att ta bort viewportbaserade höjdkrav från appens huvudskal. Apple touch icon använder PNG-format för iOS-kompatibilitet. Ändringen är inte verifierad på fysisk iPhone; zoom-/scrollfelet är fortsatt under utredning.'
};

export default function AdminMenu({company,onClose,onOpenMembers}){
 const [rows,setRows]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState('');
 useEffect(()=>{
  let active=true;
  const load=async()=>{
   setLoading(true);
   const {data,error}=await supabase.from('app_release_notes').select('*').order('created_at',{ascending:false}).limit(50);
   if(!active)return;
   if(error)setError(error.message);else setRows((data||[]).filter(row=>row.version!==CURRENT_RELEASE.version));
   setLoading(false);
  };
  load();
  return()=>{active=false};
 },[]);
 return <div className="modal-backdrop" onClick={onClose}><section className="admin-modal" onClick={e=>e.stopPropagation()}>
  <header className="modal-head"><div><span className="eyebrow">ADMINISTRATION</span><h2>Adminmeny</h2></div><button className="icon-button" onClick={onClose}><X/></button></header>
  <section className="admin-status"><div className="admin-section-title"><Activity size={18}/><b>Företag och administration</b></div><p><strong>{company?.name || 'Företagets arbetsyta'}</strong></p><p>Hantera företagets användare och följ utvecklingen av Byggkalk.</p><button type="button" className="secondary-btn" onClick={onOpenMembers}>Hantera medlemmar</button></section>
  <section className="admin-history"><div className="admin-section-title"><History size={18}/><b>Versionshistorik</b></div>
   <article className="release-row"><div><b>Version {CURRENT_RELEASE.version} · {CURRENT_RELEASE.title}</b><small>{new Date(CURRENT_RELEASE.date+'T12:00:00').toLocaleDateString('sv-SE')}</small></div><p>{CURRENT_RELEASE.description}</p></article>
   {loading?<p>Hämtar tidigare historik…</p>:rows.map(row=><article className="release-row" key={row.id}><div><b>Version {row.version} · {row.title}</b><small>{new Date(row.created_at).toLocaleDateString('sv-SE')}</small></div><p>{row.description}</p></article>)}
  </section>
  {error&&<p className="auth-error">Kunde inte hämta äldre versionshistorik: {error}</p>}
 </section></div>
}
