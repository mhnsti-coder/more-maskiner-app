import React,{useEffect,useMemo,useState} from 'react';
import {listProjects} from './projectStore.js';
import {supabase} from './supabase.js';
import {jsPDF,addByggKalkPdfFooter} from './pdfExport.js';
import './projects.css';

const statusInfo={planned:{label:'Planerat',color:'#245f9d'},active:{label:'Aktivt',color:'#23865a'},completed:{label:'Avslutat',color:'#777f88'},archived:{label:'Avslutat',color:'#777f88'}};
const dateValue=value=>value?new Date(value+'T00:00:00'):null;
const formatDate=value=>value?dateValue(value).toLocaleDateString('sv-SE'):'Ej angivet';
const addMonths=(date,count)=>{const next=new Date(date);next.setMonth(next.getMonth()+count);return next;};
const monthLabel=date=>date.toLocaleDateString('sv-SE',{month:'short',year:'2-digit'}).replace('.','');
const safeName=value=>String(value||'').trim()||'Medarbetare';

export default function ProjectOverviewWorkspace({company,session,onOpenProject}){
 const [projects,setProjects]=useState([]),[members,setMembers]=useState([]),[names,setNames]=useState({}),[period,setPeriod]=useState(6),[busy,setBusy]=useState(true),[error,setError]=useState('');
 const today=new Date();today.setHours(0,0,0,0);
 const start=useMemo(()=>new Date(today.getFullYear(),today.getMonth(),1),[today.getFullYear(),today.getMonth()]);
 const end=useMemo(()=>addMonths(start,period),[start,period]);
 useEffect(()=>{let active=true;(async()=>{setBusy(true);setError('');try{
  const [rows,memberResponse,nameResponse]=await Promise.all([
   listProjects(company.id),
   supabase.from('project_members').select('project_id,user_id').eq('company_id',company.id),
   supabase.functions.invoke('company-list-members',{body:{companyId:company.id}})
  ]);
  if(memberResponse.error)throw memberResponse.error;
  if(!active)return;
  setProjects(rows||[]);setMembers(memberResponse.data||[]);
  const mapped={};for(const person of nameResponse.data?.members||[])mapped[person.user_id]=safeName(person.display_name||person.full_name||person.email);
  setNames(mapped);
 }catch(e){if(active)setError('Projektöverblicken kunde inte hämtas: '+e.message);}finally{if(active)setBusy(false);}})();return()=>{active=false;};},[company.id]);
 const visible=projects.filter(p=>p.start_date&&p.planned_end_date&&dateValue(p.planned_end_date)>=start&&dateValue(p.start_date)<end);
 const ticks=Array.from({length:period+1},(_,i)=>addMonths(start,i));
 const memberNames=project=>members.filter(m=>m.project_id===project.id).map(m=>names[m.user_id]||(m.user_id===session.user.id?'Du':'Medarbetare'));
 const position=project=>{const from=Math.max(dateValue(project.start_date),start),to=Math.min(addMonths(dateValue(project.planned_end_date),0),end);const left=Math.max(0,(from-start)/(end-start)*100);const width=Math.max(1,Math.min(100-left,(to-from)/(end-start)*100));return {left: left+'%',width:width+'%'};};
 const exportPdf=()=>{
  const pdf=new jsPDF({orientation:'landscape',unit:'mm',format:'a4'}),w=297,h=210,left=12,top=30,tableLeft=92,tableWidth=w-tableLeft-12;
  const rows=visible.length?visible:[];
  const pageSize=10;
  for(let offset=0;offset<Math.max(1,rows.length);offset+=pageSize){
   if(offset)pdf.addPage('a4','landscape');
   pdf.setTextColor(25,25,25);pdf.setFont('helvetica','bold');pdf.setFontSize(18);pdf.text('PROJEKTÖVERBLICK',left,15);
   pdf.setFont('helvetica','normal');pdf.setFontSize(9);pdf.text(company.name+' · '+formatDate(start.toISOString().slice(0,10))+' – '+formatDate(end.toISOString().slice(0,10)),left,22);
   pdf.setFontSize(8);pdf.setTextColor(90,90,90);pdf.text('Projekt',left,top-5);pdf.text('Ansvariga',48,top-5);
   ticks.forEach((tick,i)=>{const x=tableLeft+(i/period)*tableWidth;pdf.setDrawColor(215);pdf.line(x,top-2,x,h-18);pdf.text(monthLabel(tick),x+1,top-5);});
   rows.slice(offset,offset+pageSize).forEach((p,index)=>{const y=top+index*15;const info=statusInfo[p.status]||statusInfo.planned;pdf.setFont('helvetica','bold');pdf.setFontSize(8);pdf.setTextColor(30);pdf.text(String(p.project_number? p.project_number+' – ':'')+p.name,left,y+4,{maxWidth:34});pdf.setFont('helvetica','normal');pdf.setFontSize(7);pdf.text(memberNames(p).join(', ')||'–',48,y+4,{maxWidth:40});const bar=position(p);pdf.setFillColor(info.color);pdf.roundedRect(tableLeft+tableWidth*parseFloat(bar.left)/100,y,Math.max(2,tableWidth*parseFloat(bar.width)/100),7,1,1,'F');pdf.setTextColor(90);pdf.text(info.label,tableLeft+tableWidth*parseFloat(bar.left)/100+2,y+5);});
   pdf.setFontSize(7);pdf.setTextColor(110);pdf.text('Status: Planerat · Aktivt · Avslutat',left,h-10);
  }
  addByggKalkPdfFooter(pdf,w);pdf.save('Projektöverblick.pdf');
 };
 return <section className="project-overview">
  <div className="project-overview-heading"><div><span className="eyebrow">BYGGKALK / PROJEKT</span><h1>Projektöverblick</h1><p>Projektperioder och ansvariga medarbetare.</p></div><div className="project-overview-actions"><label>Visa period<select value={period} onChange={e=>setPeriod(Number(e.target.value))}><option value="3">3 månader</option><option value="6">6 månader</option><option value="12">12 månader</option></select></label><button className="primary-btn" onClick={exportPdf} disabled={busy}>Exportera PDF</button></div></div>
  {error&&<p className="status-message">{error}</p>}{busy?<p>Hämtar projekt…</p>:<>
   <div className="project-overview-grid"><div className="project-overview-left"><div className="project-overview-scale-spacer">Projekt / ansvariga</div>{visible.map(p=><button key={p.id} className="project-overview-project" onClick={()=>onOpenProject(p.id)}><b>{p.project_number?p.project_number+' – ':''}{p.name}</b><small>{memberNames(p).join(', ')||'Inga ansvariga valda'}</small><small>{formatDate(p.start_date)} – {formatDate(p.planned_end_date)}</small></button>)}{!visible.length&&<p className="project-overview-empty">Inga projekt med både startdatum och planerat slutdatum under vald period.</p>}</div><div className="project-overview-timeline"><div className="project-overview-scale">{ticks.slice(0,-1).map((tick,i)=><span key={i}>{monthLabel(tick)}</span>)}</div>{visible.map(p=>{const info=statusInfo[p.status]||statusInfo.planned;return <div className="project-overview-track" key={p.id}><button title={info.label+' · '+p.name} onClick={()=>onOpenProject(p.id)} style={{...position(p),background:info.color}}><span>{info.label}</span></button></div>;})}{!visible.length&&<div className="project-overview-empty-track">Projektens tidslinjer visas här.</div>}</div></div>
   <div className="project-overview-legend"><span><i style={{background:statusInfo.planned.color}}/>Planerat</span><span><i style={{background:statusInfo.active.color}}/>Aktivt</span><span><i style={{background:statusInfo.completed.color}}/>Avslutat</span></div>
  </>}
 </section>;
}
