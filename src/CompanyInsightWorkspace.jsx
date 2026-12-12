import React,{useEffect,useState} from 'react';
import {ArrowLeft,Building2,FolderOpen,FileText,Image as ImageIcon,Lock,ChevronRight,LogOut} from 'lucide-react';
import {supabase} from './supabase.js';
import './projects.css';
import './companyInsight.css';
import { buildCompanyInsightTimeEstimate, formatCompanyInsightHours } from './companyInsightTimeEstimate.js';

const fmt=value=>value?new Date(value).toLocaleString('sv-SE'):'—';
const facadeLabel=name=>{const value=String(name||'Fasad');if(value.includes('BK-LEGACY:')){const close=value.indexOf(']');return (close>=0?value.slice(close+1):value.replace('BK-LEGACY:','')).trim()||'Fasad';}const match=value.match(/(front|back|gable1|gable2)$/i);return match?({front:'Framsida',back:'Baksida',gable1:'Gavel 1',gable2:'Gavel 2'}[match[1].toLowerCase()]||value):value;};
const labels={
 area:'Yta',item:'Dimension',group:'Virke',waste:'Spill',length:'Längd',kind:'Typ',type:'Materialtyp',
 excelLpm:'Beräknad löpmeter',excelBoards:'Beräknat antal brädor',boardLengthM:'Brädlängd',
 wastePercent:'Spillpåslag',recommendedLpm:'Rekommenderad löpmeter',recommendedBoards:'Rekommenderat antal brädor',
 quantity:'Antal',width:'Bredd',height:'Höjd',count:'Antal',customer:'Kund',address:'Adress',
};
const labelFor=key=>labels[key]||String(key).replace(/([A-Z])/g,' $1').replace(/[_-]+/g,' ').replace(/^./,s=>s.toUpperCase());
const displayValue=(key,value)=>{
 if(value===null||value===undefined||value==='')return '—';
 if(typeof value==='boolean')return value?'Ja':'Nej';
 if(Array.isArray(value))return value.length?value.map(v=>displayValue('',v)).join(', '):'—';
 if(typeof value==='object')return Object.entries(value).map(([k,v])=>labelFor(k)+': '+displayValue(k,v)).join(' · ');
 if(key==='group')return ({ohyvlat:'Ohyvlat virke',hyvlat:'Hyvlat virke',spontat:'Spontat virke',panel:'Panel'}[value]||String(value));
 if(key==='item'&&/^\\d+$/.test(String(value)))return value+' mm';
 if(key==='waste'||key==='wastePercent')return String(value).includes('%')?String(value):value+' %';
 if(key==='area')return value+' m²';
 if(key==='length'||key==='boardLengthM')return value+' m';
 if(key==='excelLpm'||key==='recommendedLpm')return value+' löpm';
 return String(value);
};
const rowsFor=value=>value&&typeof value==='object'&&!Array.isArray(value)?Object.entries(value):[['value',value]];
function CompanyInsightTimeEstimateDetails({estimate}){
 const summary=buildCompanyInsightTimeEstimate(estimate.input_values,estimate.result_values);
 return <div className="company-insight-time-estimate">
  <section className="company-insight-time-lines"><div className="panel-heading"><h3>Arbetsmoment</h3></div>
   {!summary.lines.length?<p>Inga arbetsmoment finns sparade i tidsuppskattningen.</p>:summary.lines.map((line,index)=><article className="company-insight-time-line" key={line.id}>
    <div className="company-insight-time-line-heading"><span className="company-insight-time-index">{index+1}</span><div><h4>{line.activity}</h4><small>{line.category}{line.point?' · Punkt '+line.point:''}</small></div></div>
    <div className="company-insight-time-values"><div><span>Mängd</span><b>{line.quantity}</b></div><div><span>Referenstid</span><b>{formatCompanyInsightHours(line.referenceHours)}</b></div><div><span>Egen uppskattad tid</span><b>{formatCompanyInsightHours(line.ownHours)}</b></div></div>
    {line.referenceStatus&&<p className="company-insight-time-note">{line.referenceStatus}</p>}
   </article>)}
  </section>
  <section className="company-insight-time-totals"><h3>Sammanställning</h3><div><span>Total referenstid</span><b>{formatCompanyInsightHours(summary.referenceTotal)}</b></div><div><span>Total egen uppskattad tid</span><b>{formatCompanyInsightHours(summary.ownTotal)}</b></div>{summary.missingReferenceCount>0&&<small>{summary.missingReferenceCount} arbetsmoment saknar beräkningsbar referenstid.</small>}</section>
 </div>;
}


export default function CompanyInsightWorkspace({company,onExit}){
 const [projects,setProjects]=useState([]),[calculations,setCalculations]=useState([]),[timeEstimates,setTimeEstimates]=useState([]),[diaryEntries,setDiaryEntries]=useState([]);
 const [section,setSection]=useState('home'),[selectedProject,setSelectedProject]=useState(null),[bundle,setBundle]=useState(null),[selectedCalculation,setSelectedCalculation]=useState(null),[selectedTimeEstimate,setSelectedTimeEstimate]=useState(null);
 const [loading,setLoading]=useState(true),[error,setError]=useState(''),[diaryError,setDiaryError]=useState('');
 const invoke=async(action,values={})=>{
  const {data,error}=await supabase.functions.invoke('superuser-company-insight',{body:{action,...values}});
  if(error){let message=error.message||'Kunde inte hämta företagsinsyn.';try{const payload=await error.context?.clone?.().json();if(payload?.error)message=payload.error;}catch{}throw new Error(message);}
  if(data?.error)throw new Error(data.error);return data;
 };
 const load=async()=>{setLoading(true);setError('');setDiaryError('');const [companyResult,timeResult,diaryResult]=await Promise.allSettled([invoke('list_company_data',{companyId:company.id}),invoke('list_time_estimates',{companyId:company.id}),invoke('list_diary_entries',{companyId:company.id})]);if(companyResult.status==='fulfilled'){setProjects(companyResult.value.projects||[]);setCalculations(companyResult.value.calculations||[]);}else{setProjects([]);setCalculations([]);setError(companyResult.reason?.message||'Kunde inte hämta företagets projekt och beräkningar.');}if(timeResult.status==='fulfilled')setTimeEstimates(timeResult.value.timeEstimates||[]);else setTimeEstimates([]);if(diaryResult.status==='fulfilled')setDiaryEntries(diaryResult.value.entries||[]);else{setDiaryEntries([]);setDiaryError(diaryResult.reason?.message||'Kunde inte hämta företagets dagbok.');}setLoading(false);};
 useEffect(()=>{setSection('home');setSelectedProject(null);setBundle(null);setSelectedCalculation(null);setSelectedTimeEstimate(null);load();},[company.id]);
 const openProject=async project=>{setSelectedProject(project);setBundle(null);setSelectedCalculation(null);setLoading(true);setError('');try{setBundle(await invoke('get_project_detail',{companyId:company.id,projectId:project.id}));}catch(e){setError(e.message);}finally{setLoading(false);}};
 const openCalculation=async calculation=>{setLoading(true);setError('');try{const data=await invoke('get_calculation_detail',{companyId:company.id,calculationId:calculation.id});setSelectedCalculation(data.calculation);}catch(e){setError(e.message);}finally{setLoading(false);}};
 const goHome=()=>{setSection('home');setSelectedProject(null);setBundle(null);setSelectedCalculation(null);setSelectedTimeEstimate(null);setError('');};
 const back=()=>{if(selectedProject){setSelectedProject(null);setBundle(null);}else if(selectedCalculation)setSelectedCalculation(null);else if(selectedTimeEstimate)setSelectedTimeEstimate(null);else goHome();setError('');};
 const nav=id=>{setSection(id);setSelectedProject(null);setBundle(null);setSelectedCalculation(null);setSelectedTimeEstimate(null);setError('');};
 const jsonRows=value=>rowsFor(value);
 return <div className="app-shell company-insight-shell">
  <header className="topbar company-insight-topbar">
   <div className="crumb"><b>{company.name}</b><span> / Företagsinsyn</span></div>
   <div className="company-insight-actions"><span className="company-insight-readonly"><Lock size={14}/> ENDAST LÄSNING</span><button className="outline-btn" onClick={onExit}><LogOut size={16}/> Avsluta företagsinsyn</button></div>
  </header>
  <main className="main"><div className="content">
   <section className="company-insight-banner"><div><span className="eyebrow">AKTIVT FÖRETAG</span><h2><Building2 size={22}/> {company.name}</h2></div><span className="company-insight-readonly"><Lock size={15}/> FÖRETAGSINSYN · ENDAST LÄSNING</span></section>
   {error&&<p className="auth-error">{error}</p>}
   {loading&&<p>Hämtar företagets uppgifter…</p>}
   {!loading&&!selectedProject&&!selectedCalculation&&!selectedTimeEstimate&&section==='home'&&<div className="company-insight-home"><header className="home-heading"><div><span className="eyebrow">FÖRETAGSINSYN</span><h1>{company.name}</h1><p>Välj vilket underlag du vill granska. Allt visas endast i läsläge.</p></div></header><div className="home-grid"><button type="button" className="home-card home-card-quiet" onClick={()=>nav('projects')}><span className="home-card-icon"><FolderOpen size={24}/></span><b className="home-card-title">Projektboxen</b><span className="home-card-desc">Visa och öppna företagets projekt, fasadbilder och fönster- och dörrmarkeringar.</span><span className="home-card-arrow">Öppna →</span></button><button type="button" className="home-card home-card-quiet" onClick={()=>nav('calculations')}><span className="home-card-icon"><FileText size={24}/></span><b className="home-card-title">Sparade beräkningar</b><span className="home-card-desc">Visa företagets sparade beräkningar, indata och resultat.</span><span className="home-card-arrow">Öppna →</span></button><button type="button" className="home-card home-card-quiet" onClick={()=>nav('time-estimates')}><span className="home-card-icon"><FileText size={24}/></span><b className="home-card-title">Tidsuppskattning</b><span className="home-card-desc">Läs företagets sparade tidsuppskattningar och arbetsmoment.</span><span className="home-card-arrow">Öppna →</span></button><button type="button" className="home-card home-card-quiet" onClick={()=>nav('diary')}><span className="home-card-icon"><FileText size={24}/></span><b className="home-card-title">Dagbok</b><span className="home-card-desc">Läs företagets tidsregistreringar, projekt, datum och kommentarer.</span><span className="home-card-arrow">Öppna →</span></button></div></div>}
   {!loading&&!selectedProject&&!selectedCalculation&&!selectedTimeEstimate&&section==='projects'&&<section className="projects-workspace"><button className="home-back" onClick={goHome}>← Till företagets startsida</button><h2>Projektarkiv</h2><p>Företagets sparade projekt.</p>{!projects.length?<p>Inga sparade projekt.</p>:projects.map(project=><button type="button" className="project-list-row" key={project.id} onClick={()=>openProject(project)}><span><b>{project.name||'Namnlöst projekt'}</b><small>{project.customer||'Ingen kund'} · {project.address||'Ingen adress'} · Uppdaterat {fmt(project.updated_at)}</small></span><ChevronRight size={17}/></button>)}</section>}
   {!loading&&!selectedProject&&!selectedCalculation&&!selectedTimeEstimate&&section==='time-estimates'&&<section className="projects-workspace"><button className="home-back" onClick={goHome}>← Till företagets startsida</button><h2>Tidsuppskattningar</h2><p>Företagets sparade tidsuppskattningar. Endast läsning.</p>{!timeEstimates.length?<p>Inga sparade tidsuppskattningar.</p>:timeEstimates.map(item=><button type="button" className="project-list-row" key={item.id} onClick={()=>setSelectedTimeEstimate(item)}><span><b>{item.title||'Tidsuppskattning'}</b><small>{item.project_name||'Inget projektnamn'} · {fmt(item.updated_at||item.created_at)}</small></span><ChevronRight size={17}/></button>)}</section>}
   {!loading&&!selectedProject&&!selectedCalculation&&!selectedTimeEstimate&&section==='diary'&&<section className="projects-workspace"><button className="home-back" onClick={goHome}>← Till företagets startsida</button><h2>Dagbok</h2><p>Alla företagets tidsregistreringar. Endast läsning.</p>{diaryError?<p className="auth-error">{diaryError}</p>:!diaryEntries.length?<p>Inga tidsregistreringar finns.</p>:diaryEntries.map(entry=><article className="project-summary" key={entry.id}><b>{entry.project_name||'Projekt saknas'} · {entry.work_date}</b><p>{entry.author_name} · {entry.hours} timmar{entry.entry_type==='time_range'&&entry.start_time&&entry.end_time?' · '+String(entry.start_time).slice(0,5)+'–'+String(entry.end_time).slice(0,5):''}{entry.break_minutes?' · Rast '+entry.break_minutes+' min':''}</p>{entry.comment&&<p>{entry.comment}</p>}</article>)}</section>}
   {selectedTimeEstimate&&<section className="projects-workspace"><button className="secondary-btn" onClick={back}><ArrowLeft size={16}/> Till tidsuppskattningar</button><div className="page-heading"><div><div className="eyebrow">TIDSUPPSKATTNING · {company.name.toUpperCase()}</div><h1>{selectedTimeEstimate.title||'Tidsuppskattning'}</h1><p>{selectedTimeEstimate.project_name||'Inget projekt'} · Sparad {fmt(selectedTimeEstimate.created_at)}</p></div></div><CompanyInsightTimeEstimateDetails estimate={selectedTimeEstimate}/><p className="company-insight-readonly"><Lock size={14}/> Tidsuppskattningen visas i skrivskyddat läge.</p></section>}
   {!loading&&!selectedProject&&!selectedCalculation&&!selectedTimeEstimate&&section==='calculations'&&<section className="projects-workspace"><button className="home-back" onClick={goHome}>← Till företagets startsida</button><h2>Sparade beräkningar</h2><p>Företagets gemensamma beräkningsarkiv.</p>{!calculations.length?<p>Inga sparade beräkningar.</p>:calculations.map(calc=><button type="button" className="project-list-row" key={calc.id} onClick={()=>openCalculation(calc)}><span><b>{calc.title||'Namnlös beräkning'}</b><small>{({material:'Materialåtgång',wall:'Reglar, stomme & panel',roof:'Takberäkning',trall:'Trall',trim:'Smyg & foder',openings:'Fönster & dörrar'}[calc.calculation_type]||calc.calculation_type||'Beräkning')} · {fmt(calc.updated_at||calc.created_at)}{calc.project_name?' · '+calc.project_name:''}</small></span><ChevronRight size={17}/></button>)}</section>}
   {selectedProject&&bundle&&<section className="projects-workspace">
    <button className="secondary-btn" onClick={back}><ArrowLeft size={16}/> Till projektarkivet</button>
    <div className="section-title"><h2>{bundle.project.name}</h2></div><p>{bundle.project.customer||'Ingen kund'}{bundle.project.address?' · '+bundle.project.address:''}</p>
    {bundle.project.notes&&<section className="project-summary"><b>Projektanteckningar</b><p>{bundle.project.notes}</p></section>}
    <h3><ImageIcon size={18}/> Fasadbilder ({bundle.facades?.length||0})</h3>
    {!bundle.facades?.length?<p>Inga fasadbilder sparade.</p>:<div className="facade-grid">{bundle.facades.map(facade=><section className="facade-card" key={facade.id}><h3>{facadeLabel(facade.name)}</h3><div className="facade-photo-wrap" style={{cursor:'default'}}><img src={facade.signed_url} alt={facade.name||'Fasadbild'}/>{facade.openings?.map(o=><span className="opening-pin" key={o.id} style={{left:o.x_percent+'%',top:o.y_percent+'%'}}>{o.marker_number}</span>)}</div>{facade.openings?.map(o=><div className="opening-row" key={o.id}><span>#{o.marker_number} · {o.opening_type==='door'?'Dörr':'Fönster'} · {o.module_width_mm||'—'} × {o.module_height_mm||'—'} mm{o.notes?' · '+o.notes:''}</span></div>)}</section>)}</div>}
    <div className="project-summary">{bundle.facades?.length||0} fasadbilder · {bundle.facades?.reduce((sum,f)=>sum+(f.openings?.length||0),0)||0} öppningar</div>
    <p className="company-insight-readonly"><Lock size={14}/> Projektet visas i skrivskyddat läge. Inga ändringar kan göras.</p>
   </section>}
   {selectedCalculation&&<section className="projects-workspace"><button className="secondary-btn" onClick={back}><ArrowLeft size={16}/> Till beräkningsarkivet</button><div className="page-heading"><div><div className="eyebrow">SPARAD BERÄKNING · {company.name.toUpperCase()}</div><h1>{selectedCalculation.title||'Namnlös beräkning'}</h1><p>{({material:'Materialåtgång',wall:'Reglar, stomme & panel',roof:'Takberäkning',trall:'Trall',trim:'Smyg & foder',openings:'Fönster & dörrar'}[selectedCalculation.calculation_type]||selectedCalculation.calculation_type||'Beräkning')} · Sparad {fmt(selectedCalculation.created_at)}</p></div></div>{selectedCalculation.project_name&&<p><b>Projekt:</b> {selectedCalculation.project_name}</p>}{selectedCalculation.notes&&<section className="project-summary"><b>Anteckningar</b><p>{selectedCalculation.notes}</p></section>}<div className="workspace company-insight-calculation"><section className="input-panel"><div className="panel-heading"><h3>Indata</h3></div>{jsonRows(selectedCalculation.input_values).map(([key,value])=><div className="result-row" key={key}><span>{labelFor(key)}</span><b>{displayValue(key,value)}</b></div>)}</section><section className="result-panel"><div className="panel-heading"><h3>Beräkningsresultat</h3></div>{jsonRows(selectedCalculation.result_values).map(([key,value])=><div className="result-row" key={key}><span>{labelFor(key)}</span><b>{displayValue(key,value)}</b></div>)}</section></div><p className="company-insight-readonly"><Lock size={14}/> Beräkningen visas i skrivskyddat läge.</p></section>}
  </div></main>
 </div>;
}
