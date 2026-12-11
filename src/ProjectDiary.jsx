import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight, Clock3, Download, Plus, Save, Trash2, X } from 'lucide-react';
import { supabase } from './supabase.js';
import { downloadReportPdf } from './pdfExport.js';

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
const blankForm = date => ({id:'',project_id:'',work_date:date,entry_type:'hours',hours:'',start_time:'',end_time:'',break_minutes:'0',comment:''});

export default function ProjectDiary({company,session,onBack}) {
  const today=isoDate(new Date());
  const [projects,setProjects]=useState([]);
  const [entries,setEntries]=useState([]);
  const [comments,setComments]=useState([]);
  const [selectedDate,setSelectedDate]=useState(today);
  const [view,setView]=useState('day');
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
  const [pdfTo,setPdfTo]=useState(today);\n  const [selectedComments,setSelectedComments]=useState([]);\n  const [newComment,setNewComment]=useState('');\n  const [showCommentPicker,setShowCommentPicker]=useState(false);

  const range=useMemo(()=>periodFor(parseDate(selectedDate),view),[selectedDate,view]);
  const load=async()=>{
    setLoading(true);setError('');
    const [projectResult,entryResult,commentResult]=await Promise.all([
      supabase.from('projects').select('id,name').eq('company_id',company.id).order('name'),
      supabase.from('project_diary_entries').select('id,project_id,project_name,work_date,entry_type,hours,start_time,end_time,break_minutes,comment').eq('company_id',company.id).eq('user_id',session.user.id).gte('work_date',range[0]).lte('work_date',range[1]).order('work_date').order('created_at'),
      supabase.from('project_diary_comments').select('id,comment').eq('company_id',company.id).eq('user_id',session.user.id).order('comment')
    ]);
    if(projectResult.error||entryResult.error||commentResult.error){setError('Kunde inte hämta dagboken. Kontrollera att databasmigreringen är installerad.');setProjects(projectResult.data||[]);setEntries(entryResult.data||[]);setComments(commentResult.data||[]);}
    else{setProjects(projectResult.data||[]);setEntries(entryResult.data||[]);setComments(commentResult.data||[]);}
    setLoading(false);
  };
  useEffect(()=>{load();},[company.id,session.user.id,range[0],range[1]]);
  const visibleEntries=useMemo(()=>projectFilter==='all'?entries:entries.filter(item=>item.project_id===projectFilter),[entries,projectFilter]);
  const total=visibleEntries.reduce((sum,item)=>sum+Number(item.hours||0),0);
  const byProject=useMemo(()=>{const map=new Map();visibleEntries.forEach(item=>map.set(item.project_id,{name:item.project_name,hours:(map.get(item.project_id)?.hours||0)+Number(item.hours||0)}));return [...map.entries()].map(([id,value])=>({id,...value})).sort((a,b)=>a.name.localeCompare(b.name,'sv'));},[visibleEntries]);
  const dailyGroups=useMemo(()=>{const map=new Map();visibleEntries.forEach(item=>{if(!map.has(item.work_date))map.set(item.work_date,[]);map.get(item.work_date).push(item);});return [...map.entries()].sort((a,b)=>a[0].localeCompare(b[0]));},[visibleEntries]);
  const computedHours=form.entry_type==='time_range'?durationHours(form.start_time,form.end_time,form.break_minutes):Number(String(form.hours).replace(',','.'))||0;
  const openNew=()=>{setForm(blankForm(selectedDate));setSelectedComments([]);setNewComment('');setEditing(false);setShowForm(true);setShowCommentPicker(false);setError('');setNotice('');};
  const openEdit=item=>{setForm({id:item.id,project_id:item.project_id,work_date:item.work_date,entry_type:item.entry_type,hours:String(item.hours),start_time:item.start_time||'',end_time:item.end_time||'',break_minutes:String(item.break_minutes||0),comment:item.comment||''});setSelectedComments((item.comment||'').split('\\n').map(value=>value.trim()).filter(Boolean));setNewComment('');setEditing(true);setShowForm(true);setShowCommentPicker(false);setError('');setNotice('');};
  const save=async event=>{
    event.preventDefault();setSaving(true);setError('');setNotice('');
    if(!form.project_id){setError('Välj ett projekt.');setSaving(false);return;}
    if(form.entry_type==='time_range'&&(!form.start_time||!form.end_time||form.end_time<=form.start_time)){setError('Sluttiden måste vara senare än starttiden.');setSaving(false);return;}
    if(!(computedHours>0)||computedHours>24){setError('Ange en giltig arbetstid.');setSaving(false);return;}
    const project=projects.find(item=>item.id===form.project_id);
    if(!project){setError('Projektet kunde inte hittas.');setSaving(false);return;}
    const payload={company_id:company.id,user_id:session.user.id,project_id:project.id,project_name:project.name,work_date:form.work_date,entry_type:form.entry_type,hours:Number(computedHours.toFixed(2)),start_time:form.entry_type==='time_range'?form.start_time:null,end_time:form.entry_type==='time_range'?form.end_time:null,break_minutes:form.entry_type==='time_range'?Number(form.break_minutes):0,comment:selectedComments.join('\\n')};
    const result=form.id?await supabase.from('project_diary_entries').update(payload).eq('id',form.id).eq('user_id',session.user.id):await supabase.from('project_diary_entries').insert(payload);
    if(result.error){setError('Kunde inte spara tidsregistreringen: '+result.error.message);setSaving(false);return;}
    if(selectedComments.length){await supabase.from('project_diary_comments').upsert(selectedComments.map(comment=>({company_id:company.id,user_id:session.user.id,comment})),{onConflict:'company_id,user_id,comment',ignoreDuplicates:true});}
    setShowForm(false);setShowCommentPicker(false);setSelectedDate(payload.work_date);setNotice('Tidsregistreringen är sparad.');setSaving(false);await load();
  };
  const remove=async id=>{if(!window.confirm('Ta bort tidsregistreringen?'))return;const {error:deleteError}=await supabase.from('project_diary_entries').delete().eq('id',id).eq('user_id',session.user.id);if(deleteError)setError('Kunde inte ta bort registreringen.');else await load();};
  const shiftPeriod=direction=>{const d=parseDate(selectedDate);if(view==='day')d.setDate(d.getDate()+direction);else if(view==='week')d.setDate(d.getDate()+7*direction);else d.setMonth(d.getMonth()+direction);setSelectedDate(isoDate(d));};
  const exportPdf=async()=>{
    const exportRange=customPdfPeriod?[pdfFrom,pdfTo]:range;
    if(!exportRange[0]||!exportRange[1]||exportRange[0]>exportRange[1]){setError('Välj en giltig PDF-period.');return;}
    setError('');
    const {data:pdfEntries,error:pdfError}=await supabase.from('project_diary_entries').select('id,project_id,project_name,work_date,hours,comment,start_time,end_time,break_minutes').eq('company_id',company.id).eq('user_id',session.user.id).gte('work_date',exportRange[0]).lte('work_date',exportRange[1]).order('work_date').order('created_at');
    if(pdfError){setError('Kunde inte hämta underlaget till PDF.');return;}
    const selectedEntries=projectFilter==='all'?pdfEntries||[]:(pdfEntries||[]).filter(item=>item.project_id===projectFilter);
    const projectMap=new Map();selectedEntries.forEach(item=>projectMap.set(item.project_id,{name:item.project_name,hours:(projectMap.get(item.project_id)?.hours||0)+Number(item.hours||0)}));
    const projectRows=[...projectMap.values()].sort((x,y)=>x.name.localeCompare(y.name,'sv')).map(item=>[item.name,fmtHours(item.hours)+' tim']);
    const dayMap=new Map();selectedEntries.forEach(item=>{if(!dayMap.has(item.work_date))dayMap.set(item.work_date,[]);dayMap.get(item.work_date).push(item);});
    const weekMap=new Map();[...dayMap.entries()].forEach(([date,items])=>{const monday=isoDate(mondayOf(parseDate(date)));if(!weekMap.has(monday))weekMap.set(monday,[]);weekMap.get(monday).push({date,items});});
    const sections=[...weekMap.entries()].map(([monday,days])=>{
      const rows=[];
      days.forEach(({date,items})=>{
        items.forEach(item=>{
          rows.push([dateLabel(date)+' · '+item.project_name,fmtHours(item.hours)+' tim']);
          if(item.start_time&&item.end_time)rows.push(['Tid',String(item.start_time).slice(0,5)+'–'+String(item.end_time).slice(0,5)+' · Rast '+Number(item.break_minutes||0)+' min']);
          if(item.comment)rows.push(['Kommentar',item.comment]);
        });
        const dayHours=items.reduce((sum,item)=>sum+Number(item.hours||0),0);
        rows.push(['Dagens summa',fmtHours(dayHours)+' tim']);
      });
      const weekHours=days.reduce((sum,day)=>sum+day.items.reduce((daySum,item)=>daySum+Number(item.hours||0),0),0);
      rows.push(['Veckosumma',fmtHours(weekHours)+' tim']);
      return {title:'Vecka · '+monday+' – '+isoDate(addDays(parseDate(monday),6)),rows};
    });
    const pdfTotal=selectedEntries.reduce((sum,item)=>sum+Number(item.hours||0),0);
    const subtitle=`Period: ${exportRange[0]} – ${exportRange[1]} · ${projectFilter==='all'?'Samtliga projekt':projects.find(item=>item.id===projectFilter)?.name||''}`;
    await downloadReportPdf({companyId:company.id,companyName:company.name,companyLogoPath:company.logo_path||'',title:'Projektdagbok',subtitle,sections:[{title:'Summering per projekt',rows:projectRows},...sections,{title:'Total arbetstid',rows:[['Totalt',fmtHours(pdfTotal)+' tim']]}],filename:'byggkalk-projektdagbok'});
  };
  const weekDate=parseDate(range[0]);const isoThursday=new Date(weekDate);isoThursday.setDate(weekDate.getDate()+3);const weekNumber=Math.ceil((((isoThursday-new Date(isoThursday.getFullYear(),0,1))/86400000)+1)/7);
  const periodTitle=view==='day'?dateLabel(selectedDate):view==='week'?`Vecka ${weekNumber} · ${range[0]} – ${range[1]}`:parseDate(selectedDate).toLocaleDateString('sv-SE',{month:'long',year:'numeric'});
  return <div className="tool-content project-diary">
    <section className="page-heading"><div><div className="eyebrow">BYGGKALK / PROJEKTDAGBOK</div><h1>Projektdagbok</h1><p>Din arbetstid på företagets projekt.</p></div><button className="reset-btn" onClick={onBack}><ArrowLeft size={15}/> Till startsidan</button></section>
    <div className="diary-toolbar"><div className="diary-view-switch">{[['day','Dag'],['week','Vecka'],['month','Månad']].map(([key,label])=><button key={key} className={view===key?'is-active':''} onClick={()=>setView(key)}>{label}</button>)}</div><div className="diary-period"><button className="icon-button" onClick={()=>shiftPeriod(-1)} aria-label="Föregående period"><ChevronLeft/></button><strong>{periodTitle}</strong><button className="icon-button" onClick={()=>shiftPeriod(1)} aria-label="Nästa period"><ChevronRight/></button></div><button className="secondary-btn" onClick={()=>setSelectedDate(today)}>Idag</button></div>
    <div className="diary-summary-grid"><div className="metric"><span>Total arbetstid</span><strong>{fmtHours(total)} tim</strong><small>Vald period</small></div><div className="metric"><span>Projekt</span><strong>{byProject.length}</strong><small>Med registrerad tid</small></div></div>
    <div className="diary-project-summary"><div className="diary-section-head"><h2>Tid per projekt</h2><label>Visa<select value={projectFilter} onChange={event=>setProjectFilter(event.target.value)}><option value="all">Alla projekt</option>{projects.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></label></div>{byProject.length?<div className="diary-project-list">{byProject.map(item=><div key={item.id}><span>{item.name}</span><b>{fmtHours(item.hours)} tim</b></div>)}</div>:<p className="empty-tip">Inga registreringar under vald period.</p>}</div>
    <div className="diary-entry-head"><h2>Registreringar dag för dag</h2><div className="diary-entry-actions-top"><label className="diary-custom-period"><input type="checkbox" checked={customPdfPeriod} onChange={event=>{setCustomPdfPeriod(event.target.checked);if(event.target.checked){setPdfFrom(range[0]);setPdfTo(range[1]);}}}/> Egen PDF-period</label>{customPdfPeriod&&<><input aria-label="PDF från datum" type="date" value={pdfFrom} onChange={event=>setPdfFrom(event.target.value)}/><input aria-label="PDF till datum" type="date" value={pdfTo} onChange={event=>setPdfTo(event.target.value)}/></>}<button className="secondary-btn" onClick={exportPdf}><Download size={15}/> PDF</button><button className="primary-btn" onClick={openNew}><Plus size={16}/> Registrera tid</button></div></div>
    {notice&&<p className="project-save-status">{notice}</p>}{error&&<p className="status-message">{error}</p>}
    {loading?<div className="empty-tip">Hämtar dagboken…</div>:dailyGroups.length===0?<div className="empty-tip">Inga registreringar under vald period.</div>:<div className="diary-days">{dailyGroups.map(([date,items])=><section className="diary-day" key={date}><div className="diary-day-heading"><h3>{dateLabel(date)}</h3><b>{fmtHours(items.reduce((sum,item)=>sum+Number(item.hours||0),0))} tim</b></div>{items.map(item=><div className="diary-entry" key={item.id}><div className="diary-entry-main"><b>{item.project_name}</b><strong>{fmtHours(item.hours)} tim</strong>{item.entry_type==='time_range'&&<small>{String(item.start_time).slice(0,5)}–{String(item.end_time).slice(0,5)} · Rast {item.break_minutes} min</small>}{item.comment&&<p>{item.comment}</p>}</div><div className="diary-entry-actions"><button className="icon-button" onClick={()=>openEdit(item)} aria-label="Redigera"><Clock3 size={16}/></button><button className="icon-button danger" onClick={()=>remove(item.id)} aria-label="Ta bort"><Trash2 size={16}/></button></div></div>)}</section>)}</div>}
    {showCommentPicker&&<div className="modal-backdrop diary-comment-backdrop" onClick={()=>setShowCommentPicker(false)}><section className="diary-form-modal diary-comment-modal" onClick={event=>event.stopPropagation()}><div className="modal-head"><div><span className="eyebrow">PROJEKTDAGBOK</span><h2>Välj kommentarer</h2></div><button type="button" className="icon-button" onClick={()=>setShowCommentPicker(false)}><X/></button></div><div className="diary-comment-list">{comments.map(item=><label key={item.id} className="diary-comment-option"><input type="checkbox" checked={selectedComments.includes(item.comment)} onChange={event=>setSelectedComments(current=>event.target.checked?[...current,item.comment]:current.filter(value=>value!==item.comment))}/><span>{item.comment}</span></label>)}{comments.length===0&&<p className="empty-tip">Inga sparade kommentarer ännu.</p>}</div><label className="field"><span>Lägg till ny kommentar</span><input value={newComment} onChange={event=>setNewComment(event.target.value)} placeholder="Skriv en kommentar"/></label><div className="diary-form-actions"><button type="button" className="secondary-btn" onClick={()=>setShowCommentPicker(false)}>Avbryt</button><button type="button" className="primary-btn" onClick={()=>{const value=newComment.trim();if(value&&!selectedComments.includes(value))setSelectedComments(current=>[...current,value]);setNewComment('');setShowCommentPicker(false);}}>Klar</button></div></section></div>}
    {showForm&&<div className="modal-backdrop" onClick={()=>!saving&&setShowForm(false)}><section className="diary-form-modal" onClick={event=>event.stopPropagation()}><div className="modal-head"><div><span className="eyebrow">{editing?'REDIGERA REGISTRERING':'NY TIDSREGISTRERING'}</span><h2>{editing?'Ändra arbetstid':'Registrera arbetstid'}</h2></div><button className="icon-button" onClick={()=>setShowForm(false)} disabled={saving}><X/></button></div><form onSubmit={save}><label className="field"><span>Projekt</span><select required value={form.project_id} onChange={event=>setForm(value=>({...value,project_id:event.target.value}))}><option value="">Välj projekt</option>{projects.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></label><label className="field"><span>Datum</span><input required type="date" value={form.work_date} onChange={event=>setForm(value=>({...value,work_date:event.target.value}))}/></label><div className="diary-entry-type"><label><input type="radio" checked={form.entry_type==='hours'} onChange={()=>setForm(value=>({...value,entry_type:'hours'}))}/> Antal timmar</label><label><input type="radio" checked={form.entry_type==='time_range'} onChange={()=>setForm(value=>({...value,entry_type:'time_range'}))}/> Start och sluttid</label></div>{form.entry_type==='hours'?<label className="field"><span>Arbetade timmar</span><input type="text" inputMode="decimal" placeholder="Ex. 7,5" value={form.hours} onChange={event=>setForm(value=>({...value,hours:event.target.value}))}/></label>:<><div className="diary-time-fields"><label className="field"><span>Starttid</span><input type="time" value={form.start_time} onChange={event=>setForm(value=>({...value,start_time:event.target.value}))}/></label><label className="field"><span>Sluttid</span><input type="time" value={form.end_time} onChange={event=>setForm(value=>({...value,end_time:event.target.value}))}/></label></div><label className="field"><span>Rast</span><select value={form.break_minutes} onChange={event=>setForm(value=>({...value,break_minutes:event.target.value}))}><option value="0">Ingen rast</option>{[30,45,60,75,90].map(minutes=><option key={minutes} value={minutes}>{minutes} minuter</option>)}</select></label><p className="diary-calculated-time">Arbetad tid: <b>{fmtHours(computedHours)} tim</b></p></>}<div className="field"><span>Kommentarer (valfritt)</span><button type="button" className="diary-comment-open" onClick={()=>setShowCommentPicker(true)}>{selectedComments.length?selectedComments.length+' valda kommentarer':'Välj kommentarer'} <ChevronRight size={16}/></button>{selectedComments.length>0&&<div className="diary-selected-comments">{selectedComments.map(comment=><span key={comment}>{comment}</span>)}</div>}</div>{error&&<p className="status-message">{error}</p>}<div className="diary-form-actions"><button type="button" className="secondary-btn" onClick={()=>setShowForm(false)} disabled={saving}>Avbryt</button><button type="submit" className="primary-btn" disabled={saving}><Save size={16}/>{saving?'Sparar…':'Spara tid'}</button></div></form></section></div>}
  </div>;
}
