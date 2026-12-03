import React,{useCallback,useEffect,useState} from 'react';
import {ArrowLeft,MessageSquare,Plus,RefreshCw,Send,Check,Trash2,Clock} from 'lucide-react';
import {supabase} from './supabase.js';

export default function Interninfo({company,session,onBack}){
 const [posts,setPosts]=useState([]),[reads,setReads]=useState(new Set()),[loading,setLoading]=useState(true);
 const [showCompose,setShowCompose]=useState(false),[title,setTitle]=useState(''),[body,setBody]=useState('');
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const canPublish=['owner','admin'].includes(company.role);
 const load=useCallback(async()=>{
  setLoading(true);setError('');
  const {data:postRows,error:postError}=await supabase.from('interninfo_posts')
   .select('id,company_id,author_id,title,body,created_at,updated_at')
   .eq('company_id',company.id).order('created_at',{ascending:false}).limit(100);
  if(postError){setError('Kunde inte hämta Interninfo. Kontrollera att databasmigreringen är installerad. '+postError.message);setPosts([]);setLoading(false);return;}
  setPosts(postRows||[]);
  const ids=(postRows||[]).map(p=>p.id);
  if(ids.length){
   const {data:readRows,error:readError}=await supabase.from('interninfo_reads').select('post_id').eq('user_id',session.user.id).in('post_id',ids);
   if(readError)setError('Inläggen kunde hämtas, men lässtatus kunde inte hämtas.');
   setReads(new Set((readRows||[]).map(r=>r.post_id)));
  }else setReads(new Set());
  setLoading(false);
 },[company.id,session.user.id]);
 useEffect(()=>{load();},[load]);
 const markRead=async postId=>{
  if(reads.has(postId))return;
  const {error}=await supabase.from('interninfo_reads').upsert({post_id:postId,user_id:session.user.id},{onConflict:'post_id,user_id'});
  if(error){setError('Kunde inte uppdatera lässtatus: '+error.message);return;}
  setReads(old=>new Set([...old,postId]));
 };
 const publish=async e=>{
  e.preventDefault();setBusy(true);setError('');setNotice('');
  const cleanTitle=title.trim(),cleanBody=body.trim();
  if(!cleanTitle){setError('Skriv en rubrik.');setBusy(false);return;}
  const {data,error}=await supabase.from('interninfo_posts').insert({
   company_id:company.id,author_id:session.user.id,title:cleanTitle,body:cleanBody
  }).select('id').single();
  if(error)setError('Kunde inte publicera informationen: '+error.message);
  else{setTitle('');setBody('');setShowCompose(false);setNotice('Informationen har publicerats för företagets medlemmar.');await load();}
  setBusy(false);
 };
 const remove=async post=>{
  if(!window.confirm('Vill du ta bort det här inlägget?'))return;
  setBusy(true);setError('');
  const {error}=await supabase.from('interninfo_posts').delete().eq('id',post.id);
  if(error)setError('Kunde inte ta bort inlägget: '+error.message);
  else{setPosts(old=>old.filter(p=>p.id!==post.id));setNotice('Inlägget har tagits bort.');}
  setBusy(false);
 };
 const unread=posts.filter(p=>!reads.has(p.id)).length;
 return <div className="tool-content interninfo-page">
  <section className="page-heading interninfo-heading">
   <div><div className="eyebrow">BYGGKALK / FÖRETAG</div><h1><MessageSquare size={25}/> Interninfo</h1><p>Information och meddelanden som delas med medlemmarna i {company.name}.</p></div>
   <div className="interninfo-actions"><button className="secondary-btn" onClick={load} disabled={loading||busy}><RefreshCw size={15}/> Uppdatera</button>{canPublish&&<button className="primary-btn" onClick={()=>setShowCompose(x=>!x)}><Plus size={16}/> Ny information</button>}</div>
  </section>
  <button className="home-back" onClick={onBack}><ArrowLeft size={15}/> Till startsidan</button>
  <div className="interninfo-summary"><b>{posts.length} inlägg</b><span>{unread} olästa för dig</span></div>
  {notice&&<p className="auth-notice">{notice}</p>}{error&&<p className="auth-error">{error}</p>}
  {showCompose&&canPublish&&<form className="interninfo-compose" onSubmit={publish}>
   <h2>Publicera information</h2>
   <label>Rubrik<input required maxLength="160" value={title} onChange={e=>setTitle(e.target.value)} placeholder="Vad behöver medarbetarna veta?"/></label>
   <label>Meddelande<textarea rows="6" maxLength="12000" value={body} onChange={e=>setBody(e.target.value)} placeholder="Skriv informationen här…"/></label>
   <div className="interninfo-compose-actions"><button type="button" className="secondary-btn" onClick={()=>setShowCompose(false)} disabled={busy}>Avbryt</button><button className="primary-btn" disabled={busy||!title.trim()}><Send size={15}/>{busy?'Publicerar…':'Publicera'}</button></div>
   <small>Publiceras endast till medlemmar i {company.name}.</small>
  </form>}
  {loading?<div className="interninfo-empty">Hämtar företagets information…</div>:posts.length===0?<div className="interninfo-empty"><MessageSquare size={30}/><b>Ingen information publicerad ännu</b><span>{canPublish?'Publicera det första meddelandet till företagets medlemmar.':'Här visas information från företagets administratörer.'}</span></div>:<div className="interninfo-list">{posts.map(post=><article className={'interninfo-post '+(!reads.has(post.id)?'is-unread':'')} key={post.id} onClick={()=>markRead(post.id)}>
   <div className="interninfo-post-top"><div><span className="interninfo-date"><Clock size={13}/>{new Date(post.created_at).toLocaleString('sv-SE')}</span>{!reads.has(post.id)&&<span className="interninfo-unread">Oläst</span>}</div>{canPublish&&<button className="icon-button interninfo-delete" title="Ta bort inlägg" disabled={busy} onClick={e=>{e.stopPropagation();remove(post);}}><Trash2 size={16}/></button>}</div>
   <h2>{post.title}</h2>{post.body&&<p>{post.body}</p>}
   <div className="interninfo-post-foot">{reads.has(post.id)?<><Check size={14}/> Markerad som läst</>:<button className="text-button" onClick={e=>{e.stopPropagation();markRead(post.id);}}>Markera som läst</button>}</div>
  </article>)}</div>}
 </div>;
}
