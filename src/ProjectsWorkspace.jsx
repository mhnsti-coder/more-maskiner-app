import React,{useEffect,useState} from 'react';
import {Camera,FolderOpen,Plus,Trash2,Printer,ArrowLeft,Edit2,Check,X} from 'lucide-react';
import {listProjects,saveProject,getProjectBundle,saveFacade,saveOpening,deleteProject,deleteFacade,deleteOpening} from './projectStore.js';
import './projects.css';

const emptyOpening={type:'window',widthMm:'',heightMm:'',notes:''};
export default function ProjectsWorkspace({company,session}){
 const [projects,setProjects]=useState([]),[bundle,setBundle]=useState(null),[draft,setDraft]=useState({name:'',customer:'',address:'',notes:''}),[busy,setBusy]=useState(false),[error,setError]=useState(''),[pending,setPending]=useState(null),[opening,setOpening]=useState(emptyOpening),[editingOpeningId,setEditingOpeningId]=useState(null),[facadeName,setFacadeName]=useState('');
 const refresh=async()=>setProjects(await listProjects(company.id));
 useEffect(()=>{refresh().catch(e=>setError(e.message));},[company.id]);
 const open=async id=>{setBusy(true);setError('');try{setBundle(await getProjectBundle(id,company.id));setPending(null);setEditingOpeningId(null);}catch(e){setError(e.message)}finally{setBusy(false)}};
 const create=async e=>{e.preventDefault();setBusy(true);setError('');try{const id=await saveProject({...draft,companyId:company.id,createdBy:session.user.id});setDraft({name:'',customer:'',address:'',notes:''});await refresh();await open(id);}catch(e){setError(e.message)}finally{setBusy(false)}};
 const upload=async e=>{const file=e.target.files?.[0];if(!file||!bundle)return;setBusy(true);setError('');try{await saveFacade({projectId:bundle.project.id,companyId:company.id,userId:session.user.id,name:facadeName||'Fasad '+(bundle.facades.length+1),imageBlob:file,mimeType:file.type});setFacadeName('');await open(bundle.project.id);}catch(e){setError(e.message)}finally{setBusy(false);e.target.value=''}};
 const place=(e,facade)=>{if(busy)return;const r=e.currentTarget.getBoundingClientRect(),rows=bundle.openings.filter(x=>x.facadeId===facade.id);setEditingOpeningId(null);setOpening(emptyOpening);setPending({facadeId:facade.id,x:(e.clientX-r.left)/r.width*100,y:(e.clientY-r.top)/r.height*100,number:Math.max(0,...rows.map(x=>x.number))+1})};
 const editOpening=o=>{setPending({facadeId:o.facadeId,x:o.x,y:o.y,number:o.number});setOpening({type:o.type,widthMm:String(o.widthMm),heightMm:String(o.heightMm),notes:o.notes||''});setEditingOpeningId(o.id)};
 const cancelOpening=()=>{setPending(null);setEditingOpeningId(null);setOpening(emptyOpening)};
 const addOpening=async e=>{e.preventDefault();setBusy(true);setError('');try{await saveOpening({...pending,...opening,id:editingOpeningId||undefined,projectId:bundle.project.id,companyId:company.id,userId:session.user.id});cancelOpening();await open(bundle.project.id)}catch(e){setError(e.message)}finally{setBusy(false)}};
 const removeProject=async()=>{if(!window.confirm('Ta bort projektet och dess bilder?'))return;setBusy(true);try{await deleteProject(bundle.project.id,company.id);setBundle(null);await refresh()}catch(e){setError(e.message)}finally{setBusy(false)}};
 const canManage=['owner','admin'].includes(company.role)||bundle?.project.created_by===session.user.id;
 const canEditOpening=o=>canManage||o.created_by===session.user.id;
 return <div className="projects-workspace">
 {!bundle?<><h2>Projektarkiv</h2><p>Samla projektuppgifter, fasadbilder, fönster och dörrar på ett ställe.</p>
 <form className="project-create" onSubmit={create}><label>Projektnamn<input required value={draft.name} onChange={e=>setDraft(x=>({...x,name:e.target.value}))} placeholder="Ex. Villa Andersson"/></label><label>Kund<input value={draft.customer} onChange={e=>setDraft(x=>({...x,customer:e.target.value}))}/></label><label>Adress<input value={draft.address} onChange={e=>setDraft(x=>({...x,address:e.target.value}))}/></label><label>Anteckningar<textarea value={draft.notes} onChange={e=>setDraft(x=>({...x,notes:e.target.value}))}/></label><button className="primary-btn" disabled={busy}><Plus size={16}/> Skapa projekt</button></form>
 <h3><FolderOpen size={18}/> Sparade projekt ({projects.length})</h3>{projects.map(p=><button className="project-list-row" key={p.id} onClick={()=>open(p.id)}><b>{p.name}</b><span>{p.customer||' '} →</span></button>)}</>
 :<>
 <button className="secondary-btn" onClick={()=>setBundle(null)}><ArrowLeft size={16}/> Alla projekt</button>
 <div className="section-title"><h2>{bundle.project.name}</h2>{canManage&&<button className="icon-button" disabled={busy} onClick={removeProject}><Trash2/></button>}</div>
 <p>{bundle.project.customer}{bundle.project.address?' · '+bundle.project.address:''}</p>
 {bundle.project.notes&&<section className="project-summary"><b>Projektanteckningar</b><p>{bundle.project.notes}</p></section>}
 <div className="facade-add"><input placeholder="Namn på fasaden" value={facadeName} onChange={e=>setFacadeName(e.target.value)}/><label className="secondary-btn"><Camera size={16}/> Lägg till foto<input type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" capture="environment" onChange={upload} hidden disabled={busy}/></label></div>
 <p>Tryck på bilden där ett fönster eller en dörr sitter för att sätta en numrerad markering.</p>
 <div className="facade-grid">{bundle.facades.map(f=><section className="facade-card" key={f.id}>
 <div className="section-title"><h3>{f.name}</h3>{canManage&&<button className="icon-button" disabled={busy} onClick={async()=>{if(!window.confirm('Ta bort fasadbilden och dess markeringar?'))return;setBusy(true);try{await deleteFacade(f.id,company.id);await open(bundle.project.id)}catch(e){setError(e.message)}finally{setBusy(false)}}}><Trash2 size={16}/></button>}</div>
 <div className="facade-photo-wrap" onClick={e=>place(e,f)}><img src={f.imageUrl} alt={f.name}/>{bundle.openings.filter(o=>o.facadeId===f.id).map(o=><span className="opening-pin" key={o.id} onClick={e=>e.stopPropagation()} style={{left:o.x+'%',top:o.y+'%'}}>{o.number}</span>)}</div>
 {bundle.openings.filter(o=>o.facadeId===f.id).map(o=><div className="opening-row" key={o.id}><span>#{o.number} · {o.type==='door'?'Dörr':'Fönster'} · {o.widthMm} × {o.heightMm} mm{o.notes?' · '+o.notes:''}</span>{canEditOpening(o)&&<><button className="icon-button" disabled={busy} aria-label="Redigera markering" onClick={()=>editOpening(o)}><Edit2 size={14}/></button><button className="icon-button" disabled={busy} aria-label="Ta bort markering" onClick={async()=>{if(!window.confirm('Ta bort markeringen?'))return;setBusy(true);try{await deleteOpening(o.id,company.id);await open(bundle.project.id)}catch(e){setError(e.message)}finally{setBusy(false)}}}><Trash2 size={14}/></button></>}</div>)}
 </section>)}</div>
 {pending&&<form className="opening-editor" onSubmit={addOpening}><h3>{editingOpeningId?'Redigera markering':'Markering'} #{pending.number}</h3><label>Typ<select value={opening.type} onChange={e=>setOpening(x=>({...x,type:e.target.value}))}><option value="window">Fönster</option><option value="door">Dörr</option></select></label><label>Modulbredd (mm)<input type="number" min="1" required value={opening.widthMm} onChange={e=>setOpening(x=>({...x,widthMm:e.target.value}))}/></label><label>Modulhöjd (mm)<input type="number" min="1" required value={opening.heightMm} onChange={e=>setOpening(x=>({...x,heightMm:e.target.value}))}/></label><label>Anteckning<input value={opening.notes} onChange={e=>setOpening(x=>({...x,notes:e.target.value}))}/></label><button className="primary-btn" disabled={busy}><Check size={16}/>{editingOpeningId?'Spara ändringar':'Spara markering'}</button><button type="button" className="secondary-btn" onClick={cancelOpening}><X size={16}/> Avbryt</button></form>}
 <div className="project-summary">{bundle.facades.length} fasadbilder · {bundle.openings.length} öppningar</div><button className="secondary-btn" onClick={()=>window.print()}><Printer size={16}/> Skriv ut / PDF</button>
 </>}
 {error&&<p className="status-message">{error}</p>}
 </div>;
}
