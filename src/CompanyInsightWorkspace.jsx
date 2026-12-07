import React,{useEffect,useState} from 'react';
import {ArrowLeft,Building2,FolderOpen,FileText,Image as ImageIcon,Lock,ChevronRight,RefreshCw,Home} from 'lucide-react';
import {supabase} from './supabase.js';
import './projects.css';
import './companyInsight.css';

const fmt=value=>value?new Date(value).toLocaleString('sv-SE'):'—';
const facadeLabel=name=>{const value=String(name||'Fasad');if(value.includes('BK-LEGACY:')){const close=value.indexOf(']');return (close>=0?value.slice(close+1):value.replace('BK-LEGACY:','')).trim()||'Fasad';}const match=value.match(/(front|back|gable1|gable2)$/i);return match?({front:'Framsida',back:'Baksida',gable1:'Gavel 1',gable2:'Gavel 2'}[match[1].toLowerCase()]||value):value;};
const labelFor=key=>String(key).replace(/([A-Z])/g,' $1').replace(/[_-]+/g,' ').replace(/^./,s=>s.toUpperCase());
const displayValue=value=>{if(value===null||value===undefined||value==='')return '—';if(typeof value==='boolean')return value?'Ja':'Nej';if(Array.isArray(value))return value.length?value.map(displayValue).join(', '):'—';if(typeof value==='object')return Object.entries(value).map(([k,v])=>labelFor(k)+': '+displayValue(v)).join(' · ');return String(value);};

export default function CompanyInsightWorkspace({company,onExit}){
 const [projects,setProjects]=useState([]),[calculations,setCalculations]=useState([]);
 const [section,setSection]=useState('home'),[selectedProject,setSelectedProject]=useState(null),[bundle,setBundle]=useState(null),[selectedCalculation,setSelectedCalculation]=useState(null);
 const [loading,setLoading]=useState(true),[error,setError]=useState('');
 const invoke=async(action,values={})=>{
  const {data,error}=await supabase.functions.invoke('superuser-company-insight',{body:{action,...values}});
  if(error){let message=error.message||'Kunde inte hämta företagsinsyn.';try{const payload=await error.context?.clone?.().json();if(payload?.error)message=payload.error;}catch{}throw new Error(message);}
  if(data?.error)throw new Error(data.error);return data;
 };
 const load=async()=>{setLoading(true);setError('');try{const data=await invoke('list_company_data',{companyId:company.id});setProjects(data.projects||[]);setCalculations(data.calculations||[]);}catch(e){setError(e.message);}finally{setLoading(false);}};
 useEffect(()=>{setSection('home');setSelectedProject(null);setBundle(null);setSelectedCalculation(null);load();},[company.id]);
 const openProject=async project=>{setSelectedProject(project);setBundle(null);setSelectedCalculation(null);setLoading(true);setError('');try{setBundle(await invoke('get_project_detail',{companyId:company.id,projectId:project.id}));}catch(e){setError(e.message);}finally{setLoading(false);}};
 const openCalculation=async calculation=>{setLoading(true);setError('');try{const data=await invoke('get_calculation_detail',{companyId:company.id,calculationId:calculation.id});setSelectedCalculation(data.calculation);}catch(e){setError(e.message);}finally{setLoading(false);}};
 const goHome=()=>{setSection('home');setSelectedProject(null);setBundle(null);setSelectedCalculation(null);setError('');};
 const back=()=>{if(selectedProject){setSelectedProject(null);setBundle(null);}else if(selectedCalculation)setSelectedCalculation(null);else goHome();setError('');};
 const nav=(id)=>{setSection(id);setSelectedProject(null);setBundle(null);setSelectedCalculation(null);setError('');};
 const jsonRows=value=>value&&typeof value==='object'&&!Array.isArray(value)?Object.entries(value):[['Värde',value]];
 return <div className="app-shell company-insight-shell">
  <aside className="sidebar">
   <div className="brand"><div className="brand-icon">BK</div><div><b>BYGGKALK</b><small>FÖRETAGSINSYN</small></div></div>
   <div className="company-side">{company.name}</div>
   <button className={section==='home'?'nav-item active':'nav-item'} onClick={goHome}><Home/><span>Företagsöversikt</span></button>
   <div className="side-label">FÖRETAGETS ARKIV</div>
   <nav>
    <button className={section==='projects'?'nav-item active':'nav-item'} onClick={()=>nav('projects')}><FolderOpen/><span>Projektarkiv</span><span className="count">{projects.length}</span></button>
    <button className={section==='calculations'?'nav-item active':'nav-item'} onClick={()=>nav('calculations')}><FileText/><span>Sparade beräkningar</span><span className="count">{calculations.length}</span></button>
   </nav>
   <div className="sidebar-bottom"><div className="source-note"><span className="green-dot"/> Global Superuser<br/><small>Endast läsning</small></div><button className="nav-item" onClick={onExit}><ArrowLeft/><span>Avsluta företagsinsyn</span></button></div>
  </aside>
  <main className="main">
   <header className="topbar"><div className="crumb"><b>{company.name}</b><span> / Företagsinsyn</span></div><span className="company-insight-readonly"><Lock size={14}/> ENDAST LÄSNING</span></header>
   <div className="content">
    <section className="company-insight-banner"><div><span className="eyebrow">AKTIVT FÖRETAG</span><h2><Building2 size={22}/> {company.name}</h2></div><span className="company-insight-readonly"><Lock size={15}/> SUPERUSER · ENDAST LÄSNING</span></section>
    {error&&<p className="auth-error">{error}</p>}
    {loading&&<p>Hämtar företagets uppgifter…</p>}
    {!loading&&!selectedProject&&!selectedCalculation&&section==='home'&&<div className="workspace"><section className="page-heading"><div><div className="eyebrow">FÖRETAGETS ARBETSYTA</div><h1>{company.name}</h1><p>Välj vad du vill granska. All information visas i skrivskyddat läge.</p></div></section><div className="home-grid"><button className="home-card" onClick={()=>nav('projects')}><FolderOpen/><b>Projektarkiv</b><span>{projects.length} sparade projekt</span><ChevronRight/></button><button className="home-card" onClick={()=>nav('calculations')}><FileText/><b>Sparade beräkningar</b><span>{calculations.length} sparade beräkningar</span><ChevronRight/></button></div></div>}
    {!loading&&!selectedProject&&!selectedCalculation&&section==='projects'&&<section className="projects-workspace"><button className="home-back" onClick={goHome}>← Företagsöversikt</button><h2>Projektarkiv</h2><p>Företagets sparade projekt.</p>{!projects.length?<p>Inga sparade projekt.</p>:projects.map(project=><button type="button" className="project-list-row" key={project.id} onClick={()=>openProject(project)}><span><b>{project.name||'Namnlöst projekt'}</b><small>{project.customer||'Ingen kund'} · {project.address||'Ingen adress'} · Uppdaterat {fmt(project.updated_at)}</small></span><ChevronRight size={17}/></button>)}</section>}
    {!loading&&!selectedProject&&!selectedCalculation&&section==='calculations'&&<section className="projects-workspace"><button className="home-back" onClick={goHome}>← Företagsöversikt</button><h2>Sparade beräkningar</h2><p>Företagets gemensamma beräkningsarkiv.</p>{!calculations.length?<p>Inga sparade beräkningar.</p>:calculations.map(calc=><button type="button" className="project-list-row" key={calc.id} onClick={()=>openCalculation(calc)}><span><b>{calc.title||'Namnlös beräkning'}</b><small>{calc.calculation_type||'Okänd typ'} · {fmt(calc.updated_at||calc.created_at)}{calc.project_name?' · '+calc.project_name:''}</small></span><ChevronRight size={17}/></button>)}</section>}
    {selectedProject&&bundle&&<section className="projects-workspace">
     <button className="secondary-btn" onClick={back}><ArrowLeft size={16}/> Till projektarkivet</button>
     <div className="section-title"><h2>{bundle.project.name}</h2></div>
     <p>{bundle.project.customer||'Ingen kund'}{bundle.project.address?' · '+bundle.project.address:''}</p>
     {bundle.project.notes&&<section className="project-summary"><b>Projektanteckningar</b><p>{bundle.project.notes}</p></section>}
     <h3><ImageIcon size={18}/> Fasadbilder ({bundle.facades?.length||0})</h3>
     {!bundle.facades?.length?<p>Inga fasadbilder sparade.</p>:<div className="facade-grid">{bundle.facades.map(facade=><section className="facade-card" key={facade.id}><h3>{facadeLabel(facade.name)}</h3><div className="facade-photo-wrap" style={{cursor:'default'}}><img src={facade.signed_url} alt={facade.name||'Fasadbild'}/>{facade.openings?.map(o=><span className="opening-pin" key={o.id} style={{left:o.x_percent+'%',top:o.y_percent+'%'}}>{o.marker_number}</span>)}</div>{facade.openings?.map(o=><div className="opening-row" key={o.id}><span>#{o.marker_number} · {o.opening_type==='door'?'Dörr':'Fönster'} · {o.module_width_mm||'—'} × {o.module_height_mm||'—'} mm{o.notes?' · '+o.notes:''}</span></div>)}</section>)}</div>}
     <div className="project-summary">{bundle.facades?.length||0} fasadbilder · {bundle.facades?.reduce((sum,f)=>sum+(f.openings?.length||0),0)||0} öppningar</div>
     <p className="company-insight-readonly"><Lock size={14}/> Projektet visas i skrivskyddat läge. Inga ändringar kan göras.</p>
    </section>}
    {selectedCalculation&&<section className="projects-workspace"><button className="secondary-btn" onClick={back}><ArrowLeft size={16}/> Till beräkningsarkivet</button><div className="page-heading"><div><div className="eyebrow">SPARAD BERÄKNING · {company.name.toUpperCase()}</div><h1>{selectedCalculation.title||'Namnlös beräkning'}</h1><p>{selectedCalculation.calculation_type||'Okänd beräkning'} · Sparad {fmt(selectedCalculation.created_at)}</p></div></div>{selectedCalculation.project_name&&<p><b>Projekt:</b> {selectedCalculation.project_name}</p>}{selectedCalculation.notes&&<section className="project-summary"><b>Anteckningar</b><p>{selectedCalculation.notes}</p></section>}<div className="workspace"><section className="input-panel"><div className="panel-heading"><h3>Indata</h3></div>{jsonRows(selectedCalculation.input_values).map(([key,value])=><div className="result-row" key={key}><span>{labelFor(key)}</span><b>{displayValue(value)}</b></div>)}</section><section className="result-panel"><div className="panel-heading"><h3>Beräkningsresultat</h3></div>{jsonRows(selectedCalculation.result_values).map(([key,value])=><div className="result-row" key={key}><span>{labelFor(key)}</span><b>{displayValue(value)}</b></div>)}</section></div><p className="company-insight-readonly"><Lock size={14}/> Beräkningen visas i skrivskyddat läge.</p></section>}
   </div>
  </main>
 </div>;
}
