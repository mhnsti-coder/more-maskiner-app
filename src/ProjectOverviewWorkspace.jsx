import React,{useEffect,useMemo,useState} from 'react';
import {ChevronLeft,ChevronRight} from 'lucide-react';
import {listProjects} from './projectStore.js';
import {supabase} from './supabase.js';
import {jsPDF,getCompanyLogoDataUrl} from './pdfExport.js';
import {BYGGKALK_PDF_MARK} from './byggkalkPdfMark.js';
import './projects.css';
const statusInfo={planned:{label:'Planerat',color:'#245f9d'},active:{label:'Aktivt',color:'#23865a'},completed:{label:'Avslutat',color:'#777f88'},archived:{label:'Avslutat',color:'#777f88'}};
const dateValue=value=>value?new Date(value+'T00:00:00'):null;
const formatDate=value=>value?dateValue(value).toLocaleDateString('sv-SE'):'Ej angivet';
const addMonths=(date,count)=>new Date(date.getFullYear(),date.getMonth()+count,1);
const addDays=(date,count)=>new Date(date.getFullYear(),date.getMonth(),date.getDate()+count);
const dayKey=date=>date.getFullYear()+'-'+String(date.getMonth()+1).padStart(2,'0')+'-'+String(date.getDate()).padStart(2,'0');
const dayLabel=date=>date.toLocaleDateString('sv-SE',{day:'numeric',month:'short'}).replace('.','');
const monthLabel=date=>date.toLocaleDateString('sv-SE',{month:'short',year:'numeric'}).replace('.','');
const monthKey=date=>date.getFullYear()+'-'+String(date.getMonth()+1).padStart(2,'0');
const safeName=value=>String(value||'').trim()||'Medarbetare';
export default function ProjectOverviewWorkspace({company,session,onOpenProject}){
 const [projects,setProjects]=useState([]),[members,setMembers]=useState([]),[names,setNames]=useState({}),[period,setPeriod]=useState(6),[periodInput,setPeriodInput]=useState('6'),[startMonth,setStartMonth]=useState(monthKey(new Date())),[viewMode,setViewMode]=useState('month'),[fortnightStart,setFortnightStart]=useState(dayKey(new Date())),[busy,setBusy]=useState(true),[error,setError]=useState('');
 const start=useMemo(()=>{if(viewMode==='fortnight'){const [y,m,d]=fortnightStart.split('-').map(Number);return new Date(y,m-1,d);}const [y,m]=startMonth.split('-').map(Number);return new Date(y,m-1,1);},[viewMode,fortnightStart,startMonth]);
 const end=useMemo(()=>viewMode==='fortnight'?addDays(start,14):addMonths(start,period),[viewMode,start,period]);
 const ticks=useMemo(()=>viewMode==='fortnight'?Array.from({length:14},(_,i)=>addDays(start,i)):Array.from({length:period},(_,i)=>addMonths(start,i)),[viewMode,start,period]);
 const periodLabel=viewMode==='fortnight'?formatDate(dayKey(start))+' – '+formatDate(dayKey(addDays(start,13))):monthLabel(start)+' – '+monthLabel(addMonths(start,period-1));
 useEffect(()=>{let active=true;(async()=>{setBusy(true);setError('');try{
  const [rows,membersResult,namesResult]=await Promise.all([listProjects(company.id),supabase.from('project_members').select('project_id,user_id').eq('company_id',company.id),supabase.functions.invoke('company-list-members',{body:{companyId:company.id}})]);
  if(membersResult.error)throw membersResult.error;if(!active)return;
  setProjects(rows||[]);setMembers(membersResult.data||[]);
  const mapped={};for(const p of namesResult.data?.members||[])mapped[p.user_id]=safeName(p.display_name||p.full_name||p.email);setNames(mapped);
 }catch(e){if(active)setError('Projektöverblicken kunde inte hämtas: '+e.message);}finally{if(active)setBusy(false);}})();return()=>{active=false;};},[company.id]);
 const visible=projects.filter(p=>p.start_date&&(!p.planned_end_date||dateValue(p.planned_end_date)>=start)&&dateValue(p.start_date)<end).sort((a,b)=>a.start_date.localeCompare(b.start_date)||String(a.name).localeCompare(String(b.name),'sv'));
 const memberNames=p=>members.filter(m=>m.project_id===p.id).map(m=>names[m.user_id]||(m.user_id===session.user.id?'Du':'Medarbetare'));
 const position=p=>{const ps=dateValue(p.start_date).getTime(),pe=p.planned_end_date?dateValue(p.planned_end_date).getTime()+86400000:end.getTime(),s=start.getTime(),e=end.getTime(),left=Math.max(0,(Math.max(ps,s)-s)/(e-s)*100),right=Math.min(100,(Math.min(pe,e)-s)/(e-s)*100);return {left:left+'%',width:Math.max(1,right-left)+'%'};};
 const shiftStart=n=>{if(viewMode==='fortnight')setFortnightStart(dayKey(addDays(start,n*14)));else setStartMonth(monthKey(addMonths(start,n)));};
 const goToday=()=>{const today=new Date();if(viewMode==='fortnight')setFortnightStart(dayKey(today));else setStartMonth(monthKey(today));};
 const showFortnight=()=>{setFortnightStart(dayKey(new Date()));setViewMode('fortnight');};
 const showMonths=()=>{setStartMonth(monthKey(new Date()));setViewMode('month');};
 const changePeriod=value=>{setPeriodInput(value);if(value!==''&&Number.isFinite(Number(value)))setPeriod(Math.max(1,Math.min(60,Number(value))));};
 const commitPeriod=()=>{const next=Math.max(1,Math.min(60,Math.trunc(Number(periodInput)||1)));setPeriod(next);setPeriodInput(String(next));};
 const exportPdf=async()=>{const companyLogo=await getCompanyLogoDataUrl(company.id,company.logo_path||'');const pdf=new jsPDF({orientation:'landscape',unit:'mm',format:'a4'}),w=297,h=210,left=12,top=34,labelWidth=78,tableLeft=left+labelWidth,tableWidth=w-tableLeft-12,tickWidth=tableWidth/ticks.length,pageSize=9,rowHeight=16;
  for(let offset=0;offset<Math.max(1,visible.length);offset+=pageSize){if(offset)pdf.addPage('a4','landscape');
   pdf.setTextColor(25,25,25);pdf.setFont('helvetica','bold');pdf.setFontSize(18);pdf.text('PROJEKTÖVERBLICK',left,15);
   pdf.setFont('helvetica','normal');pdf.setFontSize(9);pdf.text(periodLabel,left,22);
   if(companyLogo){try{pdf.addImage(companyLogo,undefined,w-44,4,30,12,undefined,'FAST');}catch{pdf.setFontSize(8);pdf.text(company.name||'Företag',w-12,12,{align:'right'});}}else{pdf.setFontSize(8);pdf.text(company.name||'Företag',w-12,12,{align:'right'});}
   pdf.setFontSize(8);pdf.setTextColor(90,90,90);pdf.text('Projekt / ansvariga',left,top-6);
   ticks.forEach((t,i)=>{const x=tableLeft+i*tickWidth;pdf.setDrawColor(215);pdf.line(x,top-3,x,h-23);pdf.setFontSize(viewMode==='fortnight'?6:8);pdf.text(viewMode==='fortnight'?dayLabel(t):monthLabel(t),x+1,top-6,{maxWidth:Math.max(2,tickWidth-2)});});
   visible.slice(offset,offset+pageSize).forEach((p,i)=>{const y=top+i*rowHeight,info=statusInfo[p.status]||statusInfo.planned;pdf.setFont('helvetica','bold');pdf.setFontSize(8);pdf.setTextColor(30);pdf.text((p.project_number?p.project_number+' – ':'')+p.name,left,y+4,{maxWidth:labelWidth-2});pdf.setFont('helvetica','normal');pdf.setFontSize(7);pdf.text((memberNames(p).join(', ')||'–')+(p.planned_end_date?'':' · Slutdatum saknas'),left,y+9,{maxWidth:labelWidth-2});const bar=position(p),x=tableLeft+tableWidth*parseFloat(bar.left)/100,bw=tableWidth*parseFloat(bar.width)/100;pdf.setFillColor(info.color);pdf.roundedRect(x,y,Math.max(2,bw),7,1,1,'F');if(bw>17){pdf.setFontSize(7);pdf.setTextColor(255);pdf.text(p.planned_end_date?info.label:info.label+' · slutdatum saknas',x+2,y+5,{maxWidth:Math.max(5,bw-4)});}});
   pdf.setFontSize(7);pdf.setTextColor(110);pdf.text('Status: Planerat · Aktivt · Avslutat',left,h-10);try{pdf.addImage(BYGGKALK_PDF_MARK,'JPEG',w-27,h-18,14,14);}catch{}
  }pdf.save('Projektöverblick.pdf');};
 return <section className="project-overview">
  <div className="project-overview-heading"><div><span className="eyebrow">BYGGKALK / PROJEKT</span><h1>Projektöverblick</h1><p>Projektperioder och ansvariga medarbetare.</p></div><div className="project-overview-actions">{viewMode==='month'&&<><label>Startmånad<input type="month" value={startMonth} onChange={e=>setStartMonth(e.target.value)}/></label><label>Visa antal månader<input type="number" min="1" max="60" step="1" value={periodInput} onChange={e=>changePeriod(e.target.value)} onBlur={commitPeriod}/></label></>}<button className="primary-btn" onClick={exportPdf} disabled={busy}>Visa PDF</button></div></div>
  <div className="project-overview-navigation"><button type="button" className="secondary-btn" onClick={()=>shiftStart(-1)}><ChevronLeft size={17}/> Föregående</button><strong>{periodLabel}</strong><button type="button" className="secondary-btn" onClick={()=>shiftStart(1)}>Nästa <ChevronRight size={17}/></button><button type="button" className="secondary-btn" onClick={goToday}>Idag</button><button type="button" className="secondary-btn" aria-pressed={viewMode==='fortnight'} onClick={showFortnight}>14 dagar</button><button type="button" className="secondary-btn" aria-pressed={viewMode==='month'} onClick={showMonths}>Månadsöverblick</button></div>
  {error&&<p className="status-message">{error}</p>}{busy?<p>Hämtar projekt…</p>:<><div className="project-overview-grid"><div className="project-overview-left"><div className="project-overview-scale-spacer">Projekt / ansvariga</div>{visible.map(p=><button key={p.id} className="project-overview-project" onClick={()=>onOpenProject(p.id)}><b>{p.project_number?p.project_number+' – ':''}{p.name}</b><small>{memberNames(p).join(', ')||'Inga ansvariga valda'}</small><small>{formatDate(p.start_date)} – {p.planned_end_date?formatDate(p.planned_end_date):'Slutdatum saknas'}</small></button>)}{!visible.length&&<p className="project-overview-empty">Inga projekt med startdatum under vald period.</p>}</div><div className="project-overview-timeline-scroll"><div className="project-overview-timeline" style={{'--overview-month-count':ticks.length,'--overview-timeline-width':Math.max(100,ticks.length*(viewMode==='fortnight'?64:100))+'px'}}><div className="project-overview-scale">{ticks.map(t=><span key={viewMode==='fortnight'?dayKey(t):monthKey(t)}>{viewMode==='fortnight'?dayLabel(t):monthLabel(t)}</span>)}</div>{visible.map(p=>{const info=statusInfo[p.status]||statusInfo.planned;return <div className="project-overview-track" key={p.id}><button title={info.label+' · '+p.name} aria-label={p.name+', '+info.label+', '+formatDate(p.start_date)+' till '+(p.planned_end_date?formatDate(p.planned_end_date):'slutdatum saknas')} onClick={()=>onOpenProject(p.id)} style={{...position(p),background:info.color}}><span>{p.planned_end_date?info.label:info.label+' · slutdatum saknas'}</span></button></div>})}{!visible.length&&<div className="project-overview-empty-track">Projektens tidslinjer visas här.</div>}</div></div></div><div className="project-overview-legend"><span><i style={{background:statusInfo.planned.color}}/>Planerat</span><span><i style={{background:statusInfo.active.color}}/>Aktivt</span><span><i style={{background:statusInfo.completed.color}}/>Avslutat</span></div></>}
 </section>;
}
