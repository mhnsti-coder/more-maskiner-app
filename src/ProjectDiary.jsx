import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ChevronDown, ChevronLeft, ChevronRight, Download, Plus, Save, Trash2, X } from 'lucide-react';
import { supabase } from './supabase.js';
import { downloadReportPdf } from './pdfExport.js';
import { projectLabel } from './ProjectCreationFields.jsx';
import ProjectStatusPicker from './ProjectStatusPicker.jsx';

const pad = value => String(value).padStart(2, '0');
const isoDate = date => `${date.getFullYear()}-${pad(date.getMonth()+1)}-${pad(date.getDate())}`;
const parseDate = value => { const [y,m,d]=String(value).split('-').map(Number); return new Date(y,m-1,d); };
const fmtHours = value => new Intl.NumberFormat('sv-SE',{maximumFractionDigits:2}).format(Number(value)||0);
const dateLabel = value => parseDate(value).toLocaleDateString('sv-SE',{weekday:'long',day:'numeric',month:'long'});
const mondayOf = date => { const d=new Date(date); d.setHours(0,0,0,0); d.setDate(d.getDate()-((d.getDay()+6)%7)); return d; };
const addDays = (date,days) => { const d=new Date(date); d.setDate(d.getDate()+days); return d; };
const periodFor = (date,view) => {
  if(view==='day') return [isoDate(date),isoDate(date)];
  if(view==='week'){const start=mondayOf(date);return [isoDate(start),isoDate(addDays(start,6))];}
  return [isoDate(new Date(date.getFullYear(),date.getMonth(),1)),isoDate(new Date(date.getFullYear(),date.getMonth()+1,0))];
};
const durationHours = (start,end,breakMinutes) => {
  if(!start||!end)return 0;
  const [sh,sm]=start.split(':').map(Number),[eh,em]=end.split(':').map(Number);
  const minutes=eh*60+em-(sh*60+sm);
  return minutes>0?Math.max(0,minutes-Number(breakMinutes||0))/60:0;
};
const blankForm = date => ({id:'',project_id:'',work_moment_id:'',work_moment_name:'',work_date:date,entry_type:'hours',hours:'',start_time:'',end_time:'',break_minutes:'0',kilometers:'',comment:''});

export default function ProjectDiary({company,session,onBack}) {
  const today=isoDate(new Date());
  const isCompanyAdmin=['admin','owner'].includes(company.role);
  const [projects,setProjects]=useState([]);
  const [entries,setEntries]=useState([]);
  const [comments,setComments]=useState([]);
  const [selectedDate,setSelectedDate]=useState(today);
  const [view,setView]=useState('week');
  const [expandedDay,setExpandedDay]=useState('');
  const [form,setForm]=useState(blankForm(today));
  const [editing,setEditing]=useState(false);
  const [showForm,setShowForm]=useState(false);
  const [loading,setLoading]=useState(true);
  const [saving,setSaving]=useState(false);
  const [error,setError]=useState('');
  const [notice,setNotice]=useState('');
  const [projectFilter,setProjectFilter]=useState('all');
  const [customPdfPeriod,setCustomPdfPeriod]=useState(false);
  const [pdfFrom,setPdfFrom]=useState(today);
  const [pdfTo,setPdfTo]=useState(today);
  const [newComment,setNewComment]=useState('');
  const [showSavedComments,setShowSavedComments]=useState(false);
  const [showProjectSummary,setShowProjectSummary]=useState(false);
  const [showDailyEntries,setShowDailyEntries]=useState(false);

  const range=useMemo(()=>periodFor(parseDate(selectedDate),view),[selectedDate,view]);
  const load=async()=>{
    setLoading(true);setError('');
    const [projectResult,entryResult,commentResult]=await Promise.all([
      supabase.from('projects').select('id,name,project_number,customer,status').eq('company_id',company.id).order('name'),
      supabase.from('project_diary_entries').select('id,user_id,project_id,project_name,work_moment_id,work_moment_name,work_date,entry_type,hours,start_time,end_time,break_minutes,kilometers,comment').eq('company_id',company.id)/*ADMIN_DIARY_FILTER*/.gte('work_date',range[0]).lte('work_date',range[1]).order('work_date').order('created_at'),
      supabase.from('project_diary_comments').select('id,comment').eq('company_id',company.id).eq('user_id',session.user.id).order('comment')
    ]);
    if(!isCompanyAdmin){const ownEntries=(entryResult.data||[]).filter(item=>item.user_id===session.user.id);entryResult.data=ownEntries;}
    if(projectResult.error||entryResult.error||commentResult.error){setError('Kunde inte hämta dagboken.');setProjects(projectResult.data||[]);setEntries(entryResult.data||[]);setComments(commentResult.data||[]);}
    else{setProjects(projectResult.data||[]);setEntries(entryResult.data||[]);setComments(commentResult.data||[]);}
    setLoading(false);
  };
  useEffect(()=>{load();},[company.id,session.user.id,range[0],range[1]]);
  useEffect(()=>{setExpandedDay('');},[selectedDate,view,projectFilter]);
  const visibleEntries=useMemo(()=>projectFilter==='all'?entries:entries.filter(item=>item.project_id===projectFilter),[entries,projectFilter]);
  const total=visibleEntries.reduce((sum,item)=>sum+Number(item.hours||0),0);
  const byProject=useMemo(()=>{const map=new Map();visibleEntries.forEach(item=>{const project=projects.find(row=>row.id===item.project_id);const group=map.get(item.project_id)||{name:projectLabel(project)||item.project_name,hours:0,moments:new Map()};const hours=Number(item.hours||0);const momentName=item.work_moment_name||'Ej valt arbetsmoment';group.hours+=hours;group.moments.set(momentName,(group.moments.get(momentName)||0)+hours);map.set(item.project_id,group);});return [...map.entries()].map(([id,value])=>({id,...value,moments:[...value.moments.entries()].map(([name,hours])=>({name,hours})).sort((a,b)=>a.name.localeCompare(b.name,'sv'))})).sort((a,b)=>a.name.localeCompare(b.name,'sv'));},[visibleEntries,projects]);
  const dailyGroups=useMemo(()=>{const map=new Map();visibleEntries.forEach(item=>{if(!map.has(item.work_date))map.set(item.work_date,[]);map.get(item.work_date).push(item);});return [...map.entries()].sort((a,b)=>a[0].localeCompare(b[0]));},[visibleEntries]);
  const weekDays=useMemo(()=>{const start=parseDate(range[0]);return Array.from({length:7},(_,index)=>isoDate(addDays(start,index))).filter((date,index)=>index<5||dailyGroups.some(([groupDate])=>groupDate===date)).map(date=>[date,dailyGroups.find(([groupDate])=>groupDate===date)?.[1]||[]]);},[range,dailyGroups]);
  const computedHours=form.entry_type==='time_range'?durationHours(form.start_time,form.end_time,form.break_minutes):Number(String(form.hours).replace(',','.'))||0;
  const openNew=()=>{setForm(blankForm(selectedDate));setNewComment('');setShowSavedComments(false);setEditing(false);setShowForm(true);setError('');setNotice('');};
  const openEdit=item=>{setForm({id:item.id,project_id:item.project_id,work_moment_id:item.work_moment_id||'',work_moment_name:item.work_moment_name||'',work_date:item.work_date,entry_type:item.entry_type,hours:String(item.hours),start_time:item.start_time||'',end_time:item.end_time||'',break_minutes:String(item.break_minutes||0),kilometers:item.kilometers===null||item.kilometers===undefined?'':String(item.kilometers),comment:item.comment||''});setNewComment(item.comment||'');setShowSavedComments(false);setEditing(true);setShowForm(true);setError('');setNotice('');};
  const save=async event=>{
    event.preventDefault();setSaving(true);setError('');setNotice('');
    if(!form.project_id){setError('Välj ett projekt.');setSaving(false);return;}
    if(form.entry_type==='time_range'&&(!form.start_time||!form.end_time||form.end_time<=form.start_time)){setError('Sluttiden måste vara senare än starttiden.');setSaving(false);return;}
    if(!(computedHours>0)||computedHours>24){setError('Ange en giltig arbetstid.');setSaving(false);return;}
    const kilometers=form.kilometers.trim()===''?0:Number(String(form.kilometers).replace(',','.'));
    if(!Number.isFinite(kilometers)||kilometers<0||kilometers>10000){setError('Ange en giltig körsträcka i kilometer.');setSaving(false);return;}
    const project=projects.find(item=>item.id===form.project_id);
    if(!project){setError('Projektet kunde inte hittas.');setSaving(false);return;}
    const payload={company_id:company.id,user_id:session.user.id,project_id:project.id,project_name:projectLabel(project),work_moment_id:null,work_moment_name:form.work_moment_name.trim(),work_date:form.work_date,entry_type:form.entry_type,hours:Number(computedHours.toFixed(2)),start_time:form.entry_type==='time_range'?form.start_time:null,end_time:form.entry_type==='time_range'?form.end_time:null,break_minutes:form.entry_type==='time_range'?Number(form.break_minutes):0,kilometers:Number(kilometers.toFixed(2)),comment:newComment.trim()};
    const result=form.id?await supabase.from('project_diary_entries').update(payload).eq('id',form.id).eq('user_id',session.user.id):await supabase.from('project_diary_entries').insert(payload);
    if(result.error){setError('Kunde inte spara tidsregistreringen: '+result.error.message);setSaving(false);return;}
    const commentsToRemember=[...new Set(newComment.split('\n').map(value=>value.trim()).filter(Boolean))].filter(comment=>comment.length>0&&comment.length<=500);
    let saveNotice='Tidsregistreringen är sparad.';
    if(commentsToRemember.length){const {error:commentSaveError}=await supabase.from('project_diary_comments').upsert(commentsToRemember.map(comment=>({company_id:company.id,user_id:session.user.id,comment})),{onConflict:'company_id,user_id,comment',ignoreDuplicates:true});if(commentSaveError){saveNotice='Tidsregistreringen sparades, men kommentarerna kunde inte sparas som snabbval.';}}
    setShowForm(false);setSelectedDate(payload.work_date);setNotice(saveNotice);setSaving(false);await load();
  };
  const remove=async id=>{if(!window.confirm('Ta bort tidsregistreringen?'))return;const {error:deleteError}=await supabase.from('project_diary_entries').delete().eq('id',id).eq('user_id',session.user.id);if(deleteError)setError('Kunde inte ta bort registreringen.');else await load();};
  const shiftPeriod=direction=>{const d=parseDate(selectedDate);if(view==='day')d.setDate(d.getDate()+direction);else if(view==='week')d.setDate(d.getDate()+7*direction);else d.setMonth(d.getMonth()+direction);setSelectedDate(isoDate(d));};
  const exportPdf=async()=>{
    const exportRange=customPdfPeriod?[pdfFrom,pdfTo]:range;
    if(!exportRange[0]||!exportRange[1]||exportRange[0]>exportRange[1]){setError('Välj en giltig PDF-period.');return;}
    setError('');
    const {data:pdfEntries,error:pdfError}=await supabase.from('project_diary_entries').select('id,user_id,project_id,project_name,work_moment_id,work_moment_name,work_date,hours,comment,start_time,end_time,break_minutes,kilometers').eq('company_id',company.id).gte('work_date',exportRange[0]).lte('work_date',exportRange[1]).order('work_date').order('created_at');
    if(pdfError){setError('Kunde inte hämta underlaget till PDF.');return;}
    const ownOrAdminEntries=isCompanyAdmin?(pdfEntries||[]):(pdfEntries||[]).filter(item=>item.user_id===session.user.id);
    const selectedEntries=projectFilter==='all'?ownOrAdminEntries:ownOrAdminEntries.filter(item=>item.project_id===projectFilter);
    const groupedProjects=new Map();
    const groupedDrives=new Map();
    selectedEntries.forEach(item=>{
      const key=item.project_id||item.project_name||'';
      if(!groupedProjects.has(key))groupedProjects.set(key,{name:item.project_name||'Projekt utan namn',hours:0,entries:[]});
      const group=groupedProjects.get(key);
      group.hours+=Number(item.hours||0);
      group.entries.push({
        sortDate:item.work_date,
        sortTime:item.start_time||'',
        date:dateLabel(item.work_date),
        hours:fmtHours(item.hours)+' tim',
        time:item.start_time&&item.end_time
          ? String(item.start_time).slice(0,5)+'–'+String(item.end_time).slice(0,5)+' · Rast '+Number(item.break_minutes||0)+' min'
          : '',
        workMoment:[item.work_moment_name,item.comment].filter(Boolean).join(' · ')
      });
      if(Number(item.kilometers)>0){if(!groupedDrives.has(key))groupedDrives.set(key,{name:item.project_name||'Projekt utan namn',hours:0,entries:[]});const drive=groupedDrives.get(key);drive.hours+=Number(item.kilometers);drive.entries.push({sortDate:item.work_date,date:dateLabel(item.work_date),hours:fmtHours(item.kilometers)+' km',time:'',workMoment:''});}
    });
    const projectGroups=[...groupedProjects.values()]
      .map(group=>({...group,entries:group.entries
        .sort((a,b)=>a.sortDate.localeCompare(b.sortDate)||(a.sortTime||'').localeCompare(b.sortTime||''))
        .map(({sortDate,sortTime,...entry})=>entry)}))
      .sort((a,b)=>a.name.localeCompare(b.name,'sv'));
    const driveReportRows=[...groupedDrives.values()].sort((a,b)=>a.name.localeCompare(b.name,'sv')).flatMap(group=>[...group.entries.sort((a,b)=>a.sortDate.localeCompare(b.sortDate)).map(entry=>[group.name+' – '+entry.date,entry.hours]),['Summa '+group.name,fmtHours(group.hours)+' km']]);
    const pdfTotal=selectedEntries.reduce((sum,item)=>sum+Number(item.hours||0),0);
    const subtitle=`Period: ${exportRange[0]} – ${exportRange[1]} · ${projectFilter==='all'?'Samtliga projekt':projectLabel(projects.find(item=>item.id===projectFilter))||''}`;
    await downloadReportPdf({
      companyId:company.id,
      companyName:company.name,
      companyLogoPath:company.logo_path||'',
      title:'Dagbok',
      subtitle,
      sections:[
        {title:'Arbetstid per projekt',projectGroups},
        ...(driveReportRows.length?[{title:'Körsträcka per projekt',rows:driveReportRows}]:[]),
        {title:'Total arbetstid',rows:[['Totalt',fmtHours(pdfTotal)+' tim']]}
      ],
      filename:'byggkalk-dagbok'
    });
  };
  const weekDate=parseDate(range[0]);const isoThursday=new Date(weekDate);isoThursday.setDate(weekDate.getDate()+3);const weekNumber=Math.ceil((((isoThursday-new Date(isoThursday.getFullYear(),0,1))/86400000)+1)/7);
  const periodTitle=view==='day'?dateLabel(selectedDate):view==='week'?`Vecka ${weekNumber} · ${range[0]} – ${range[1]}`:parseDate(selectedDate).toLocaleDateString('sv-SE',{month:'long',year:'numeric'});
  return <div className="tool-content project-diary">
    <section className="page-heading"><div><div className="eyebrow">BYGGKALK / DAGBOK</div><h1>Dagbok</h1><p>Din arbetstid på företagets projekt.</p></div><button className="reset-btn" onClick={onBack}><ArrowLeft size={15}/> Till startsidan</button></section>
    <section className="diary-register-section" aria-labelledby="diary-register-title">
      <div className="diary-register-copy"><h2 id="diary-register-title">Registrera arbetstid</h2><p>Tryck här för att lägga in arbetstid på ett av företagets projekt.</p></div>
      <button className="primary-btn diary-primary-action" onClick={openNew}><Plus size={18}/> Registrera tid</button>
    </section>
    <div className="diary-section-divider" aria-hidden="true"/>
    <section className="diary-overview-section" aria-labelledby="diary-overview-title">
      <div className="diary-main-section-heading"><h2 id="diary-overview-title">Överblick</h2><p>Sammanställning av arbetstid och tid per projekt under vald period.</p></div>
      <div className="diary-toolbar"><div className="diary-view-switch">{[['day','Dag'],['week','Vecka'],['month','Månad']].map(([key,label])=><button key={key} className={view===key?'is-active':''} onClick={()=>setView(key)}>{label}</button>)}</div><div className="diary-period"><button className="icon-button" onClick={()=>shiftPeriod(-1)} aria-label="Föregående period"><ChevronLeft/></button><strong>{periodTitle}</strong><button className="icon-button" onClick={()=>shiftPeriod(1)} aria-label="Nästa period"><ChevronRight/></button></div><button className="secondary-btn" onClick={()=>setSelectedDate(today)}>Idag</button></div>
      <div className="diary-summary-grid"><div className="metric"><span>Total arbetstid</span><strong>{fmtHours(total)} tim</strong><small>Vald period</small></div><div className="metric"><span>Projekt</span><strong>{byProject.length}</strong><small>Med registrerad tid</small></div></div>
      <div className="diary-project-summary"><div className="diary-section-head"><button type="button" className="diary-collapse-toggle" aria-expanded={showProjectSummary} onClick={()=>setShowProjectSummary(value=>!value)}><span><h2>Tid per projekt</h2><small>{byProject.length} {byProject.length===1?'projekt':'projekt'} · {fmtHours(total)} tim</small></span><ChevronDown className={showProjectSummary?'is-expanded':''} size={19}/></button><label>Visa<ProjectStatusPicker projects={projects} value={projectFilter} onChange={setProjectFilter} includeAll allLabel="Alla projekt" placeholder="Välj projekt"/></label></div>{showProjectSummary&&(byProject.length?<div className="diary-project-list">{byProject.map(item=><div className="diary-project-summary-item" key={item.id}><div className="diary-project-summary-total"><span>{item.name}</span><b>{fmtHours(item.hours)} tim</b></div><div className="diary-project-moment-totals">{item.moments.map(moment=><small key={moment.name}>{moment.name}<b>{fmtHours(moment.hours)} tim</b></small>)}</div></div>)}</div>:<p className="empty-tip">Inga registreringar under vald period.</p>)}</div>
    </section>
    <div className="diary-section-divider" aria-hidden="true"/>
    <div className="diary-entry-head"><div className="diary-main-section-heading"><button type="button" className="diary-collapse-toggle diary-entry-collapse-toggle" aria-expanded={showDailyEntries} onClick={()=>setShowDailyEntries(value=>!value)}><span><h2>Registreringar dag för dag</h2><small>{dailyGroups.length} {dailyGroups.length===1?'dag':'dagar'} · {fmtHours(total)} tim</small></span><ChevronDown className={showDailyEntries?'is-expanded':''} size={19}/></button>{showDailyEntries&&<p>Här hittar du dina sparade tidsregistreringar och kan granska, redigera eller exportera dem till PDF.</p>}</div><div className="diary-entry-actions-top"><label className="diary-custom-period"><input type="checkbox" checked={customPdfPeriod} onChange={event=>{setCustomPdfPeriod(event.target.checked);if(event.target.checked){setPdfFrom(range[0]);setPdfTo(range[1]);}}}/> Egen PDF-period</label>{customPdfPeriod&&<><input aria-label="PDF från datum" type="date" value={pdfFrom} onChange={event=>setPdfFrom(event.target.value)}/><input aria-label="PDF till datum" type="date" value={pdfTo} onChange={event=>setPdfTo(event.target.value)}/></>}<button className="secondary-btn" onClick={exportPdf}><Download size={15}/> PDF</button></div></div>
    {notice&&<p className="project-save-status">{notice}</p>}{error&&<p className="status-message">{error}</p>}
    {showDailyEntries&&(loading?<div className="empty-tip">Hämtar dagboken…</div>:<div className="diary-days">{(view==='week'?weekDays:dailyGroups).map(([date,items])=><section className="diary-day" key={date}><button type="button" className="diary-day-toggle" aria-expanded={expandedDay===date} onClick={()=>setExpandedDay(current=>current===date?'':date)}><span>{dateLabel(date)}</span><span className="diary-day-total">{fmtHours(items.reduce((sum,item)=>sum+Number(item.hours||0),0))} tim</span><ChevronDown className={expandedDay===date?'is-expanded':''} size={18}/></button>{expandedDay===date&&(items.length?items.map(item=><div className="diary-entry" key={item.id}><div className="diary-entry-main"><b>{projectLabel(projects.find(project=>project.id===item.project_id))||item.project_name}</b><small className="diary-entry-work-moment">{item.work_moment_name||'Ej valt arbetsmoment'}{isCompanyAdmin&&item.user_id!==session.user.id?' · Annan medarbetare':''}</small><strong>{fmtHours(item.hours)} tim</strong>{item.entry_type==='time_range'&&<small>{String(item.start_time).slice(0,5)}–{String(item.end_time).slice(0,5)} · Rast {item.break_minutes} min</small>}{item.kilometers>0&&<small>Körsträcka: {fmtHours(item.kilometers)} km</small>}{item.comment&&<p>{item.comment}</p>}</div>{item.user_id===session.user.id&&<div className="diary-entry-actions"><button className="secondary-btn diary-edit-button" onClick={()=>openEdit(item)}>Redigera</button><button className="icon-button danger" onClick={()=>remove(item.id)} aria-label="Ta bort"><Trash2 size={16}/></button></div>}</div>):<p className="diary-empty-day">Ingen registrerad tid.</p>)}</section>)}</div>)}
    {showForm&&<div className="modal-backdrop" onClick={()=>!saving&&setShowForm(false)}><section className="diary-form-modal" onClick={event=>event.stopPropagation()}><div className="modal-head"><div><span className="eyebrow">{editing?'REDIGERA TIDRAPPORTERING':'NY TIDSREGISTRERING'}</span><h2>{editing?'Redigera tidrapportering':'Registrera arbetstid'}</h2></div><button className="icon-button" onClick={()=>setShowForm(false)} disabled={saving}><X/></button></div><form onSubmit={save}><label className="field"><span>Projekt</span><ProjectStatusPicker projects={projects} value={form.project_id} onChange={project_id=>setForm(value=>({...value,project_id,work_moment_id:'',work_moment_name:''}))} placeholder="Välj projekt" includeCompleted={false} disabled={saving}/></label><label className="field"><span>Arbetsmoment (valfritt)</span><input type="text" value={form.work_moment_name} onChange={event=>setForm(value=>({...value,work_moment_name:event.target.value,work_moment_id:''}))} disabled={saving} placeholder="Ex. Rivning av tak" maxLength={200}/></label><label className="field"><span>Datum</span><input required type="date" value={form.work_date} onChange={event=>setForm(value=>({...value,work_date:event.target.value}))}/></label><label className="field"><span>Körsträcka (km, valfritt)</span><input type="text" inputMode="decimal" placeholder="Ex. 24,5" value={form.kilometers} onChange={event=>setForm(value=>({...value,kilometers:event.target.value}))} disabled={saving}/></label><div className="diary-entry-type"><label><input type="radio" checked={form.entry_type==='hours'} onChange={()=>setForm(value=>({...value,entry_type:'hours'}))}/> Antal timmar</label><label><input type="radio" checked={form.entry_type==='time_range'} onChange={()=>setForm(value=>({...value,entry_type:'time_range'}))}/> Start och sluttid</label></div>{form.entry_type==='hours'?<label className="field"><span>Arbetade timmar</span><input type="text" inputMode="decimal" placeholder="Ex. 7,5" value={form.hours} onChange={event=>setForm(value=>({...value,hours:event.target.value}))}/></label>:<><div className="diary-time-fields"><label className="field"><span>Starttid</span><input type="time" value={form.start_time} onChange={event=>setForm(value=>({...value,start_time:event.target.value}))}/></label><label className="field"><span>Sluttid</span><input type="time" value={form.end_time} onChange={event=>setForm(value=>({...value,end_time:event.target.value}))}/></label></div><label className="field"><span>Rast</span><select value={form.break_minutes} onChange={event=>setForm(value=>({...value,break_minutes:event.target.value}))}><option value="0">Ingen rast</option>{[30,45,60,75,90].map(minutes=><option key={minutes} value={minutes}>{minutes} minuter</option>)}</select></label><p className="diary-calculated-time">Arbetad tid: <b>{fmtHours(computedHours)} tim</b></p></>}<div className="field diary-comments-field"><span>Kommentar (valfritt)</span><textarea rows={3} value={newComment} onChange={event=>setNewComment(event.target.value)} placeholder="Skriv en egen kommentar…" maxLength={500}/>{comments.length>0&&<div className="diary-saved-comment-picker"><button type="button" className="diary-saved-comment-toggle" aria-expanded={showSavedComments} onClick={()=>setShowSavedComments(value=>!value)}>{showSavedComments?'Dölj sparade kommentarer':'Välj bland sparade kommentarer'} <ChevronDown size={16}/></button>{showSavedComments&&<div className="diary-saved-comment-options">{comments.map(item=><button type="button" key={item.id} onClick={()=>{setNewComment(value=>value.trim()?value.trimEnd()+'\n'+item.comment:item.comment);setShowSavedComments(false);}}>{item.comment}</button>)}</div>}</div>}</div>{error&&<p className="status-message">{error}</p>}<div className="diary-form-actions"><button type="button" className="secondary-btn" onClick={()=>setShowForm(false)} disabled={saving}>Avbryt</button><button type="submit" className="primary-btn" disabled={saving}><Save size={16}/>{saving?'Sparar…':editing?'Uppdatera':'Spara tid'}</button></div></form></section></div>}
  </div>;
}
