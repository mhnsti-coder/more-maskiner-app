import React,{useState} from 'react';
import {supabase} from './supabase.js';
import {Eye,RefreshCw,ChevronDown,Image as ImageIcon,FileText,Lock} from 'lucide-react';

export default function CompanyInsight({companies,onEnterCompany}){
 const [companyId,setCompanyId]=useState('');
 const [projects,setProjects]=useState([]);
 const [calculations,setCalculations]=useState([]);
 const [selectedProject,setSelectedProject]=useState(null);
 const [bundle,setBundle]=useState(null);
 const [loading,setLoading]=useState(false);
 const [error,setError]=useState('');
 const [loaded,setLoaded]=useState(false);
 const invoke=async(action,values={})=>{
  const {data,error}=await supabase.functions.invoke('superuser-company-insight',{body:{action,...values}});
  if(error)throw new Error(data?.error||error.message||'Kunde inte hämta företagsinsyn.');
  if(data?.error)throw new Error(data.error);
  return data;
 };
 const chooseCompany=async id=>{
  setCompanyId(id);setProjects([]);setCalculations([]);setSelectedProject(null);setBundle(null);setLoaded(false);setError('');
  if(!id)return;
  setLoading(true);
  try{const data=await invoke('list_company_data',{companyId:id});setProjects(data.projects||[]);setCalculations(data.calculations||[]);setLoaded(true);}
  catch(e){setError(e.message);}
  finally{setLoading(false);}
 };
 const openProject=async project=>{
  setSelectedProject(project);setBundle(null);setError('');setLoading(true);
  try{const data=await invoke('get_project_detail',{companyId,projectId:project.id});setBundle(data);}
  catch(e){setError(e.message);}
  finally{setLoading(false);}
 };
 const fmt=value=>value?new Date(value).toLocaleString('sv-SE'):'—';
 return <details className="admin-collapsible company-insight">
  <summary><span><Eye size={18}/> Företagsinsyn</span><small>Granska företagens sparade projekt och kalkyler – endast läsning</small></summary>
  <section className="admin-history">
   <div className="company-insight-warning"><Lock size={16}/><span>Endast läsning. Inget kan ändras, skapas eller raderas här. Varje insynstillfälle loggas.</span></div>
   <label>Välj företag<select value={companyId} onChange={e=>chooseCompany(e.target.value)}><option value="">Välj företag</option>{companies.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
   {companyId&&<button type="button" className="auth-primary" disabled={!loaded||loading||!companies.find(c=>c.id===companyId)} onClick={()=>onEnterCompany?.(companies.find(c=>c.id===companyId))}><Eye size={16}/> Öppna företagsmiljön – endast läsning</button>}
   {loading&&<p>Hämtar företagsdata…</p>}
   {error&&<p className="auth-error">{error}</p>}
   {loaded&&!loading&&<div className="company-insight-overview">
    <div className="field-grid"><article className="release-row"><b>{projects.length}</b><small>Sparade projekt</small></article><article className="release-row"><b>{calculations.length}</b><small>Sparade kalkyler</small></article></div>
    <h3>Projekt</h3>
    {!projects.length?<p>Företaget har inga sparade projekt.</p>:projects.map(project=><article className="release-row" key={project.id}>
     <button type="button" className="company-insight-project" onClick={()=>openProject(project)}><span><b>{project.name||'Namnlöst projekt'}</b><small>{project.customer||'Ingen kund angiven'} · {project.address||'Ingen adress'} · Uppdaterat {fmt(project.updated_at)}</small></span><ChevronDown size={17}/></button>
     {selectedProject?.id===project.id&&bundle&&<div className="company-insight-detail">
      <p><b>Kund:</b> {bundle.project.customer||'—'}</p><p><b>Adress:</b> {bundle.project.address||'—'}</p><p><b>Status:</b> {bundle.project.status||'—'}</p><p><b>Anteckningar:</b> {bundle.project.notes||'Inga anteckningar'}</p>
      <h4><ImageIcon size={16}/> Fasadbilder ({bundle.facades?.length||0})</h4>
      {!bundle.facades?.length?<p>Inga fasadbilder sparade.</p>:<div className="company-insight-photos">{bundle.facades.map(photo=><figure key={photo.id}><img src={photo.signed_url} alt={photo.name||'Fasadbild'}/><figcaption>{photo.name||'Fasad'} · {photo.openings?.length||0} markeringar</figcaption>{photo.openings?.map(o=><small key={o.id}>#{o.marker_number} {o.opening_type} · {o.module_width_mm||'—'} × {o.module_height_mm||'—'} mm · {o.notes||'Ingen notering'}</small>)}</figure>)}</div>}
     </div>}
    </article>)}
    <h3><FileText size={17}/> Sparade byggkalkyler</h3>
    {!calculations.length?<p>Inga sparade kalkyler för företaget.</p>:calculations.map(calc=><article className="release-row" key={calc.id}><b>{calc.title||'Namnlös kalkyl'}</b><small>{calc.calculation_type||'Okänd typ'} · {fmt(calc.updated_at||calc.created_at)}{calc.project_name?' · '+calc.project_name:''}</small>{calc.notes&&<p>{calc.notes}</p>}<details><summary>Visa sparade värden</summary><pre>{JSON.stringify({indata:calc.input_values,resultat:calc.result_values},null,2)}</pre></details></article>)}
   </div>}
  </section>
 </details>;
}
