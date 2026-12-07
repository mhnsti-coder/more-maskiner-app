import React,{useCallback,useEffect,useState} from 'react';
import {ArrowLeft,MessageSquare,Plus,RefreshCw,Send,Check,Trash2,Clock,Paperclip,Download,FileText,X} from 'lucide-react';
import {supabase} from './supabase.js';
import {persistInterninfoAttachment} from './interninfoAttachmentPersistence.js';
import {deleteInterninfoPost} from './interninfoPostDeletion.js';
import {downloadReportPdf} from './pdfExport.js';

const BUCKET='interninfo-attachments';
const MAX_FILE_SIZE=15*1024*1024;
const ALLOWED_TYPES=new Set([
 'image/jpeg','image/png','image/webp','image/gif','application/pdf',
 'application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document',
 'application/vnd.ms-excel','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
 'text/plain','text/csv'
]);
const VAPID_PUBLIC_KEY=import.meta.env.VITE_VAPID_PUBLIC_KEY;
const vapidBytes=value=>{
 const normalized=value.replace(/-/g,'+').replace(/_/g,'/');
 const raw=atob(normalized+'='.repeat((4-normalized.length%4)%4));
 return Uint8Array.from(raw,char=>char.charCodeAt(0));
};
const safeName=name=>name.normalize('NFKD').replace(/[^a-zA-Z0-9._-]+/g,'_').replace(/^_+|_+$/g,'').slice(-100)||'bilaga';

export default function Interninfo({company,session,onBack}){
 const [posts,setPosts]=useState([]),[reads,setReads]=useState(new Set()),[readReceipts,setReadReceipts]=useState({}),[attachments,setAttachments]=useState({});
 const [loading,setLoading]=useState(true),[showCompose,setShowCompose]=useState(false),[title,setTitle]=useState(''),[body,setBody]=useState('');
 const [files,setFiles]=useState([]),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const [members,setMembers]=useState([]),[recipientMode,setRecipientMode]=useState('all'),[selectedRecipients,setSelectedRecipients]=useState([]);
 const [pushState,setPushState]=useState('checking'),[expandedReceipts,setExpandedReceipts]=useState({});
 const canPublish=true;
 const isAdmin=company.role==='admin';
 const load=useCallback(async()=>{
  setLoading(true);setError('');
  const {data:postRows,error:postError}=await supabase.from('interninfo_posts')
   .select('id,company_id,author_id,title,body,created_at,updated_at,recipient_scope,recipient_user_ids')
   .eq('company_id',company.id).order('created_at',{ascending:false}).limit(100);
  if(postError){setError('Kunde inte hämta Interninfo. Kontrollera att databasmigreringen är installerad. '+postError.message);setPosts([]);setLoading(false);return;}
  const rows=postRows||[];setPosts(rows);
  {
   const {data:memberRows,error:memberError}=await supabase.from('company_members').select('user_id,full_name,role').eq('company_id',company.id).order('created_at',{ascending:true});
   if(memberError)setError('Kunde inte hämta mottagarlistan: '+memberError.message);
   else setMembers((memberRows||[]).map(m=>({id:m.user_id,name:m.full_name?.trim()||'Medarbetare',role:m.role})));
  }
  const ids=rows.map(p=>p.id);
  if(ids.length){
   const receiptQuery=supabase.from('interninfo_reads').select('post_id,user_id,read_at').in('post_id',ids);
   const [{data:readRows,error:readError},{data:fileRows,error:fileError}]=await Promise.all([
    receiptQuery,
    supabase.from('interninfo_attachments').select('id,post_id,company_id,object_path,file_name,mime_type,file_size').in('post_id',ids)
   ]);
   if(readError)setError('Inläggen kunde hämtas, men lässtatus kunde inte hämtas.');
   if(fileError)setError('Bilagor kunde inte hämtas: '+fileError.message);
   setReads(new Set((readRows||[]).filter(r=>r.user_id===session.user.id).map(r=>r.post_id)));
   const receipts={};
   for(const receipt of readRows||[])(receipts[receipt.post_id]??=[]).push(receipt);
   setReadReceipts(receipts);
   const grouped={};
   for(const file of fileRows||[])(grouped[file.post_id]??=[]).push(file);
   setAttachments(grouped);
  }else{setReads(new Set());setReadReceipts({});setAttachments({});}
  setLoading(false);
 },[company.id,session.user.id,isAdmin]);
 useEffect(()=>{load();},[load]);
 useEffect(()=>{
  const channel=supabase.channel('interninfo-company-'+company.id)
   .on('postgres_changes',{event:'*',schema:'public',table:'interninfo_posts',filter:'company_id=eq.'+company.id},()=>load())
   .on('postgres_changes',{event:'*',schema:'public',table:'interninfo_reads'},()=>load())
   .subscribe();
  return()=>{supabase.removeChannel(channel)};
 },[company.id,load]);
 useEffect(()=>{
  let alive=true;
  if(!('serviceWorker' in navigator)||!('PushManager' in window)){setPushState('unsupported');return()=>{alive=false};}
  navigator.serviceWorker.register('/sw.js').then(reg=>reg.pushManager.getSubscription()).then(async sub=>{
   if(!sub){if(alive)setPushState('off');return;}
   const {data,error}=await supabase.from('interninfo_push_subscriptions').select('id')
    .eq('company_id',company.id).eq('user_id',session.user.id).eq('endpoint',sub.endpoint).maybeSingle();
   if(alive)setPushState(!error&&data?'on':'off');
  }).catch(()=>{if(alive)setPushState('off')});
  return()=>{alive=false};
 },[company.id,session.user.id]);
 const markRead=async postId=>{
  if(reads.has(postId)||posts.find(post=>post.id===postId)?.author_id===session.user.id)return;
  const {error}=await supabase.from('interninfo_reads').upsert({post_id:postId,user_id:session.user.id},{onConflict:'post_id,user_id'});
  if(error){setError('Kunde inte uppdatera lässtatus: '+error.message);return;}
  setReads(old=>new Set([...old,postId]));
 };
 const chooseFiles=e=>{
  const selected=Array.from(e.target.files||[]);
  const valid=[];
  for(const file of selected){
   if(file.size<=0||file.size>MAX_FILE_SIZE){setError(file.name+' är tom eller större än 15 MB.');continue;}
   if(!ALLOWED_TYPES.has(file.type)){setError(file.name+' har en filtyp som inte stöds.');continue;}
   valid.push(file);
  }
  setFiles(old=>[...old,...valid].slice(0,8));
  e.target.value='';
 };
 const uploadAttachments=async postId=>{
  const failures=[];
  for(const file of files){
   const objectPath=company.id+'/'+postId+'/'+crypto.randomUUID()+'-'+safeName(file.name);
   try{
    await persistInterninfoAttachment({
     createMetadata:()=>supabase.from('interninfo_attachments').insert({
      post_id:postId,company_id:company.id,object_path:objectPath,file_name:file.name,mime_type:file.type,file_size:file.size
     }).select('id').single(),
     uploadObject:()=>supabase.storage.from(BUCKET).upload(objectPath,file,{contentType:file.type,upsert:false}),
     removeObject:()=>supabase.storage.from(BUCKET).remove([objectPath]),
     deleteMetadata:id=>supabase.from('interninfo_attachments').delete().eq('id',id).eq('company_id',company.id),
    });
   }catch(error){failures.push(file.name+': '+(error.message||'kunde inte laddas upp.'));}
  }
  return failures;
 };
 const togglePush=async()=>{
  if(!VAPID_PUBLIC_KEY){setError('Pushnotiser är ännu inte konfigurerade för appen.');return;}
  setBusy(true);setError('');setNotice('');
  try{
   const registration=await navigator.serviceWorker.ready;
   let subscription=await registration.pushManager.getSubscription();
   if(subscription&&pushState==='on'){
    const endpoint=subscription.endpoint;
    const {error:deleteError}=await supabase.from('interninfo_push_subscriptions').delete()
      .eq('company_id',company.id).eq('user_id',session.user.id).eq('endpoint',endpoint);
    if(deleteError)throw deleteError;
    const {data:otherRows,error:lookupError}=await supabase.from('interninfo_push_subscriptions').select('id')
      .eq('user_id',session.user.id).eq('endpoint',endpoint);
    if(lookupError)throw lookupError;
    if(!otherRows?.length)await subscription.unsubscribe();
    setPushState('off');setNotice('Pushnotiser har stängts av för det här företaget.');
   }else{
    if(!subscription){
     const permission=await Notification.requestPermission();
     if(permission!=='granted')throw new Error('Tillåt notiser i webbläsaren för att aktivera push.');
     subscription=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:vapidBytes(VAPID_PUBLIC_KEY)});
    }
    const json=subscription.toJSON();
    if(!json.endpoint||!json.keys?.p256dh||!json.keys?.auth)throw new Error('Enheten lämnade ofullständiga pushuppgifter.');
    const {error:saveError}=await supabase.from('interninfo_push_subscriptions').upsert({
     company_id:company.id,user_id:session.user.id,endpoint:json.endpoint,p256dh:json.keys.p256dh,auth_secret:json.keys.auth
    },{onConflict:'user_id,company_id,endpoint'});
    if(saveError)throw saveError;
    setPushState('on');setNotice('Pushnotiser är aktiverade för det här företaget.');
   }
  }catch(e){setError(e.message||'Kunde inte ändra pushinställningen.');}
  setBusy(false);
 };
 const publish=async e=>{
  e.preventDefault();setBusy(true);setError('');setNotice('');
  const cleanTitle=title.trim(),cleanBody=body.trim();
  if(!cleanTitle){setError('Skriv en rubrik.');setBusy(false);return;}
  const {data,error}=await supabase.from('interninfo_posts').insert({
   company_id:company.id,author_id:session.user.id,title:cleanTitle,body:cleanBody,
   recipient_scope:recipientMode==='selected'?'selected':recipientMode==='superuser'?'superuser':'all',
   recipient_user_ids:recipientMode==='selected'?selectedRecipients:[]
  }).select('id').single();
  if(error){setError('Kunde inte publicera informationen: '+error.message);setBusy(false);return;}
  const failures=files.length?await uploadAttachments(data.id):[];
  let pushMessage='';
  if(VAPID_PUBLIC_KEY){
   const {data:pushResult,error:pushError}=await supabase.functions.invoke('interninfo-push',{body:{companyId:company.id,postId:data.id}});
   if(pushError||pushResult?.error)pushMessage=' Pushnotiser kunde inte skickas.';
   else if(pushResult?.attempted>0)pushMessage=' Push skickades till '+pushResult.sent+' enheter.';
  }
  setTitle('');setBody('');setFiles([]);setRecipientMode('all');setSelectedRecipients([]);setShowCompose(false);
  setNotice((failures.length?'Inlägget publicerades, men vissa bilagor kunde inte laddas upp: '+failures.join(' '):(recipientMode==='selected'?'Informationen har publicerats till valda mottagare.':recipientMode==='superuser'?'Informationen har skickats enbart till Global Superuser.':'Informationen har publicerats till alla företagets medlemmar och Global Superuser.'))+pushMessage);
  await load();setBusy(false);
 };
 const openAttachment=async file=>{
  setError('');
  const {data,error}=await supabase.storage.from(BUCKET).createSignedUrl(file.object_path,300);
  if(error||!data?.signedUrl){setError('Kunde inte öppna bilagan: '+(error?.message||'Länk kunde inte skapas.'));return;}
  window.location.assign(data.signedUrl);
 };
 const remove=async post=>{
  if(!window.confirm('Vill du ta bort det här inlägget och dess bilagor?'))return;
  setBusy(true);setError('');setNotice('');
  const postFiles=attachments[post.id]||[];
  const result=await deleteInterninfoPost({
   removeObjects:()=>postFiles.length
    ?supabase.storage.from(BUCKET).remove(postFiles.map(file=>file.object_path))
    :Promise.resolve({error:null}),
   deleteAttachmentMetadata:()=>supabase.from('interninfo_attachments').delete().eq('post_id',post.id).eq('company_id',company.id),
   deletePost:()=>supabase.from('interninfo_posts').delete().eq('id',post.id).eq('company_id',company.id),
  });
  if(result.phase==='storage')setError('Bilagorna kunde inte tas bort. Inlägget och filinformationen har lämnats kvar. '+result.error.message);
  else if(result.phase==='metadata')setError('Filerna togs bort, men filinformationen kunde inte rensas. Inlägget har lämnats kvar. '+result.error.message);
  else if(result.phase==='post'){
   setError('Bilagorna och filinformationen togs bort, men själva inlägget kunde inte tas bort. Försök igen. '+result.error.message);
   setAttachments(old=>({...old,[post.id]:[]}));
  }else{
   setPosts(old=>old.filter(item=>item.id!==post.id));
   setAttachments(old=>{const next={...old};delete next[post.id];return next;});
   setReads(old=>{const next=new Set(old);next.delete(post.id);return next;});
   setNotice('Inlägget och dess bilagor har tagits bort.');
  }
  setBusy(false);
 };
 const exportPostsPdf=async()=>{try{await downloadReportPdf({companyName:company.name,title:'Interninfo – sammanställning',subtitle:'Företagets interna information',sections:posts.map(post=>({title:post.title,rows:[['Publicerat',new Date(post.created_at).toLocaleString('sv-SE')],['Meddelande',post.body||'–'],['Bilagor',(attachments[post.id]||[]).map(file=>file.file_name).join(', ')||'Inga bilagor']]})),filename:'byggkalk-interninfo'});}catch(e){setError('PDF kunde inte skapas: '+(e.message||'Försök igen.'));}};
 const unread=posts.filter(p=>p.author_id!==session.user.id&&!reads.has(p.id)).length;
 return <div className="tool-content interninfo-page">
  <section className="page-heading interninfo-heading">
   <div><div className="eyebrow">BYGGKALK / FÖRETAG</div><h1><MessageSquare size={25}/> Interninfo</h1><p>Information och meddelanden som delas med medlemmarna i {company.name}.</p></div>
   <div className="interninfo-actions"><button className="secondary-btn" onClick={exportPostsPdf} disabled={loading||posts.length===0}><FileText size={15}/> Skapa PDF</button><button className="secondary-btn" onClick={load} disabled={loading||busy}><RefreshCw size={15}/> Uppdatera</button>{canPublish&&<button className="primary-btn" onClick={()=>setShowCompose(x=>!x)}><Plus size={16}/> Ny information</button>}</div>
  </section>
  <button className="home-back" onClick={onBack}><ArrowLeft size={15}/> Till startsidan</button>
  <div className="interninfo-summary"><b>{posts.length} inlägg</b><span>{unread} olästa för dig</span></div>
  <div className="interninfo-push-settings">
   <div><b>Pushnotiser</b><small>{pushState==='on'?'Aktiverade på den här enheten':pushState==='unsupported'?'Den här webbläsaren stöder inte pushnotiser':!VAPID_PUBLIC_KEY?'Väntar på appens pushkonfiguration':'Få en notis när företaget publicerar information'}</small></div>
   {pushState!=='unsupported'&&<button className="secondary-btn" disabled={busy||pushState==='checking'||!VAPID_PUBLIC_KEY} onClick={togglePush}>{pushState==='on'?'Stäng av':'Aktivera'}</button>}
  </div>
  {notice&&<p className="auth-notice">{notice}</p>}{error&&<p className="auth-error">{error}</p>}
  {showCompose&&<form className="interninfo-compose" onSubmit={publish}>
   <h2>Publicera information</h2>
   <label>Rubrik<input required maxLength="160" value={title} onChange={e=>setTitle(e.target.value)} placeholder="Vad behöver medarbetarna veta?"/></label>
   <label>Meddelande<textarea rows="6" maxLength="12000" value={body} onChange={e=>setBody(e.target.value)} placeholder="Skriv informationen här…"/></label>
   <label>Mottagare<select value={recipientMode} onChange={e=>{setRecipientMode(e.target.value);setSelectedRecipients([]);}}><option value="all">Alla medlemmar i företaget + Superuser</option><option value="selected">Välj en eller flera medlemmar</option><option value="superuser">Endast Superuser</option></select></label>
   {recipientMode==='selected'&&<div className="interninfo-recipient-list">{members.length?members.filter(m=>m.id!==session.user.id).map(member=><label key={member.id}><input type="checkbox" checked={selectedRecipients.includes(member.id)} onChange={e=>setSelectedRecipients(old=>e.target.checked?[...old,member.id]:old.filter(id=>id!==member.id))}/><span>{member.name}</span><small>{member.role==='admin'?'Administratör':'Medarbetare'}</small></label>):<small>Det finns inga andra medlemmar att välja.</small>}</div>}
   <label className="interninfo-file-picker"><Paperclip size={16}/> Lägg till bilagor<input type="file" multiple onChange={chooseFiles} accept=".jpg,.jpeg,.png,.webp,.gif,.pdf,.doc,.docx,.xls,.xlsx,.txt,.csv"/></label>
   <small>Max 8 filer, 15 MB per fil. Bilder, PDF, Office, text och CSV.</small>
   {files.length>0&&<div className="interninfo-selected-files">{files.map((f,i)=><div key={i}><FileText size={14}/><span>{f.name}</span><button type="button" className="icon-button" onClick={()=>setFiles(old=>old.filter((_,n)=>n!==i))} aria-label="Ta bort vald fil"><X size={14}/></button></div>)}</div>}
   <div className="interninfo-compose-actions"><button type="button" className="secondary-btn" onClick={()=>{setShowCompose(false);setFiles([])}} disabled={busy}>Avbryt</button><button className="primary-btn" disabled={busy||!title.trim()||(recipientMode==='selected'&&selectedRecipients.length===0)}><Send size={15}/>{busy?'Publicerar…':'Publicera'}</button></div>
   <small>{recipientMode==='all'?'Publiceras till alla medlemmar i '+company.name+' samt Global Superuser.':recipientMode==='superuser'?'Meddelandet visas endast för Global Superuser och dig som avsändare.':'Visas endast för de valda mottagarna.'}</small>
  </form>}
  {loading?<div className="interninfo-empty">Hämtar företagets information…</div>:posts.length===0?<div className="interninfo-empty"><MessageSquare size={30}/><b>Ingen information publicerad ännu</b><span>'Här kan företagets medlemmar dela information och bilagor.'</span></div>:<div className="interninfo-list">{posts.map(post=><article className={'interninfo-post '+(!reads.has(post.id)?'is-unread':'')} key={post.id} onClick={()=>markRead(post.id)}>
   <div className="interninfo-post-top"><div><span className="interninfo-date"><Clock size={13}/>{new Date(post.created_at).toLocaleString('sv-SE')}</span>{post.author_id===session.user.id?<span className="interninfo-read-status">Publicerat av dig</span>:!reads.has(post.id)&&<span className="interninfo-unread">Oläst</span>}</div>{(isAdmin||post.author_id===session.user.id)&&<button className="icon-button interninfo-delete" title="Ta bort inlägg" disabled={busy} onClick={e=>{e.stopPropagation();remove(post);}}><Trash2 size={16}/></button>}</div>
   <h2>{post.title}</h2>{post.body&&<p>{post.body}</p>}
   {(attachments[post.id]||[]).length>0&&<div className="interninfo-attachments">{attachments[post.id].map(file=><button type="button" key={file.id} className="interninfo-attachment" onClick={e=>{e.stopPropagation();openAttachment(file)}}><FileText size={16}/><span>{file.file_name}<small>{(file.file_size/1024/1024).toFixed(1)} MB</small></span><Download size={15}/></button>)}</div>}
   <div className="interninfo-post-foot">{post.author_id===session.user.id?'':reads.has(post.id)?<><Check size={14}/> Markerad som läst</>:<button className="text-button" onClick={e=>{e.stopPropagation();markRead(post.id);}}>Markera som läst</button>}</div>
   {(isAdmin||post.author_id===session.user.id)&&(()=>{const isSelected=post.recipient_scope==='selected';const isSuperuser=post.recipient_scope==='superuser';const targetIds=isSuperuser?[]:isSelected?(post.recipient_user_ids||[]):members.map(member=>member.id).filter(id=>id!==post.author_id);const validTargets=targetIds.filter(id=>id!==post.author_id);const receipts=readReceipts[post.id]||[];const readIds=new Set(receipts.map(receipt=>receipt.user_id));const targetMembers=members.filter(member=>validTargets.includes(member.id));const readMembers=targetMembers.filter(member=>readIds.has(member.id));const unreadMembers=targetMembers.filter(member=>!readIds.has(member.id));const expanded=!!expandedReceipts[post.id];return <div className="interninfo-admin-receipts"><button type="button" className="interninfo-recipient-toggle" onClick={e=>{e.stopPropagation();setExpandedReceipts(old=>({...old,[post.id]:!old[post.id]}));}}><span><b>{isSuperuser?'Endast Global Superuser':isSelected?'Utvalda mottagare':'Alla mottagare'}</b><small>{isSuperuser?'Meddelandet skickades till Global Superuser':`${validTargets.length} mottagare · ${readMembers.length} har läst · ${unreadMembers.length} olästa`}</small></span><span>{expanded?'Dölj':'Visa lista'} {expanded?'−':'+'}</span></button>{expanded&&<div className="interninfo-recipient-details">{isSuperuser?<p>Global Superuser är mottagare av detta meddelande.</p>:targetMembers.length===0?<p>Inga mottagare hittades.</p>:targetMembers.map(member=><div key={member.id}><span>{member.name}</span><small className={readIds.has(member.id)?'is-read':'is-unread'}>{readIds.has(member.id)?'Läst':'Inte läst'}</small></div>)}</div>}</div>;})()}
  </article>)}</div>}
 </div>;
}
