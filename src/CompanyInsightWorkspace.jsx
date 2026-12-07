import React,{useEffect,useState} from 'react';
import {ArrowLeft,Building2,FolderOpen,FileText,Image as ImageIcon,Lock,ChevronRight,RefreshCw} from 'lucide-react';
import {supabase} from './supabase.js';
import './companyInsight.css';

export default function CompanyInsightWorkspace({company,onExit}){
 const [projects,setProjects]=useState([]);
 const [calculations,setCalculations]=useState([]);
 const [selectedProject,setSelectedProject]=useState(null);
 const [bundle,setBundle]=useState(null);
 const [selectedCalculation,setSelectedCalculation]=useState(null);
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState('');
 const invoke=async(action,values={})=>{
  const {data,error}=await supabase.functions.invoke('superuser-company-insight',{body:{action,...values}});
  if(error){
   let message=error.message||'Kunde inte hämta företagsinsyn.';
   try{const payload=await error.context?.clone?.().json();if(payload?.error)message=payload.error;}catch{}
   throw new Error(message);
  }
  if(data?.error)throw new Error(data.error);
  return data;
 };
 const load=async()=>{
  setLoading(true);setError('');
  try{const data=await invoke('list_company_data',{companyId:company.id});setProjects(data.projects||[]);setCalculations(data.calculations||[]);}
  catch(e){setError(e.message);}
  finally{setLoading(false);}
 };
 useEffect(()=>{load();},[company.id]);
 const openProject=async project=>{
  setSelectedProject(project);setBundle(null);setSelectedCalculation(null);setLoading(true);setError('');
  try{setBundle(await invoke('get_project_detail',{companyId:company.id,projectId:project.id}));}
  catch(e){setError(e.message);}
  finally{setLoading(false);}
 };
 const fmt=value=>value?new Date(value).toLocaleString('sv-SE'):'—';
 const json=value=>JSON.stringify(value??{},null,2);
 return <div className="app-shell company-insight-shell">
  <main className="main" style={{width:'100%',maxWidth:'1100px',margin:'0 auto'}}>
   <header className="topbar company-insight-topbar">
    <div><div className="eyebrow">BYGGKALK / GLOBAL SYSTEMADMINISTRATION</div><h1 style={{fontSize:'1.2rem',margin:'4px 0'}}>Företagsinsyn</h1></div>
    <button className="secondary-btn" onClick={onExit}><ArrowLeft size={16}/> Avsluta företagsinsyn</button>
   </header>
   <div className="content">
    <section className="company-insight-banner">
     <div><span className="eyebrow">AKTIVT FÖRETAG</span><h2><Building2 size={22}/> {company.name}</h2></div>
     <span className="company-insight-readonly"><Lock size={15}/> SUPERUSER · ENDAST LÄSNING</span>
    </section>
    {error&&<p className="auth-error">{error}</p>}
    {loading&&!projects.length&&!calculations.length?<p>Hämtar företagets uppgifter…</p>:null}
    {!selectedProject&&!selectedCalculation&&<>
     <section className="company-insight-section">
      <div className="section-title"><h2><FolderOpen size={19}/> Projektarkiv ({projects.length})</h2><button className="icon-button" onClick={load} disabled={loading} title="Uppdatera"><RefreshCw size={16}/></button></div>
      {!projects.length&&!loading?<p>Inga sparade projekt.</p>:projects.map(project=><button type="button" className="project-list-row" key={project.id} onClick={()=>openProject(project)}><span><b>{project.name||'Namnlöst projekt'}</b><small>{project.customer||'Ingen kund'} · {project.address||'Ingen adress'} · Uppdaterat {fmt(project.updated_at)}</small></span><ChevronRight size={17}/></button>)}
     </section>
     <section className="company-insight-section">
      <h2><FileText size={19}/> Sparade beräkningar ({calculations.length})</h2>
      {!calculations.length?<p>Inga sparade beräkningar.</p>:calculations.map(calc=><article className="release-row" key={calc.id}>
       <button type="button" className="company-insight-project" onClick={()=>setSelectedCalculation(calc)}><span><b>{calc.title||'Namnlös beräkning'}</b><small>{calc.calculation_type||'Okänd typ'} · {fmt(calc.updated_at||calc.created_at)}{calc.project_name?' · '+calc.project_name:''}</small></span><ChevronRight size={17}/></button>
      </article>)}
     </section>
    </>}
    {selectedProject&&bundle&&<section className="company-insight-section">
     <button className="secondary-btn" onClick={()=>{setSelectedProject(null);setBundle(null);setError('')}}><ArrowLeft size={16}/> Till projektarkivet</button>
     <div className="page-heading"><div><div className="eyebrow">PROJEKT I {company.name.toUpperCase()}</div><h1>{bundle.project.name}</h1><p>{bundle.project.customer||'Ingen kund'}{bundle.project.address?' · '+bundle.project.address:''}</p></div></div>
     {bundle.project.notes&&<article className="project-summary"><b>Projektanteckningar</b><p>{bundle.project.notes}</p></article>}
     <h2><ImageIcon size={19}/> Fasadbilder ({bundle.facades?.length||0})</h2>
     {!bundle.facades?.length?<p>Inga fasadbilder sparade.</p>:<div className="company-insight-photos">{bundle.facades.map(photo=><figure key={photo.id}>
      <div style={{position:'relative'}}><img src={photo.signed_url} alt={photo.name||'Fasadbild'}/>{photo.openings?.map(o=><span key={o.id} className="opening-pin" style={{position:'absolute',left:o.x_percent+'%',top:o.y_percent+'%'}}>{o.marker_number}</span>)}</div>
      <figcaption>{photo.name||'Fasad'} · {photo.openings?.length||0} markeringar</figcaption>
      {photo.openings?.map(o=><small key={o.id}>#{o.marker_number} · {o.opening_type==='door'?'Dörr':'Fönster'} · {o.module_width_mm||'—'} × {o.module_height_mm||'—'} mm{o.notes?' · '+o.notes:''}</small>)}
     </figure>)}</div>}
     <p className="company-insight-readonly"><Lock size={14}/> Projektet visas i skrivskyddat läge. Inga ändringar kan göras.</p>
    </section>}
    {selectedCalculation&&<section className="company-insight-section">
     <button className="secondary-btn" onClick={()=>setSelectedCalculation(null)}><ArrowLeft size={16}/> Till beräkningsarkivet</button>
     <div className="page-heading"><div><div className="eyebrow">SPARAD BERÄKNING · {company.name.toUpperCase()}</div><h1>{selectedCalculation.title||'Namnlös beräkning'}</h1><p>{selectedCalculation.calculation_type||'Okänd beräkning'} · Sparad {fmt(selectedCalculation.created_at)}</p></div></div>
     {selectedCalculation.project_name&&<p><b>Projekt:</b> {selectedCalculation.project_name}</p>}
     <h3>Indata</h3><pre className="company-insight-json">{json(selectedCalculation.input_values)}</pre>
     <h3>Beräkningsresultat</h3><pre className="company-insight-json">{json(selectedCalculation.result_values)}</pre>
     {selectedCalculation.notes&&<p><b>Anteckningar:</b> {selectedCalculation.notes}</p>}
     <p className="company-insight-readonly"><Lock size={14}/> Beräkningen visas i skrivskyddat läge.</p>
    </section>}
   </div>
  </main>
 </div>;
}
