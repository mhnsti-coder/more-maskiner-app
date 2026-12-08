import React,{useCallback,useEffect,useMemo,useState} from 'react';
import {ArrowLeft,MessageSquare,Plus,RefreshCw,Send,Check,Clock,Paperclip,Download,FileText,X,Shield,Users} from 'lucide-react';
import {supabase} from './supabase.js';
import {persistInterninfoAttachment} from './interninfoAttachmentPersistence.js';
import {downloadReportPdf} from './pdfExport.js';

const BUCKET='interninfo-attachments';
const MAX_FILE_SIZE=15*1024*1024;
const ALLOWED_TYPES=new Set(['image/jpeg','image/png','image/webp','image/gif','application/pdf','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.ms-excel','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','text/plain','text/csv']);
const VAPID_PUBLIC_KEY=import.meta.env.VITE_VAPID_PUBLIC_KEY;
const vapidBytes=value=>{const normalized=value.replace(/-/g,'+').replace(/_/g,'/');const raw=atob(normalized+'='.repeat((4-normalized.length%4)%4));return Uint8Array.from(raw,char=>char.charCodeAt(0));};
const safeName=name=>name.normalize('NFKD').replace(/[^a-zA-Z0-9._-]+/g,'_').replace(/^_+|_+$/g,'').slice(-100)||'bilaga';

export default function GlobalInterninfo({session,onBack}){
 const [posts,setPosts]=useState([]),[reads,setReads]=useState(new Set()),[readReceipts,setReadReceipts]=useState({}),[expandedReceipts,setExpandedReceipts]=useState({}),[attachments,setAttachments]=useState({});
 const [companies,setCompanies]=useState([]),[directory,setDirectory]=useState([]),[loading,setLoading]=useState(true),[directoryLoading,setDirectoryLoading]=useState(true);
 const [showCompose,setShowCompose]=useState(false),[title,setTitle]=useState(''),[body,setBody]=useState(''),[recipientMode,setRecipientMode]=useState('all'),[selectedRecipients,setSelectedRecipients]=useState([]);
 const [files,setFiles]=useState([]),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState(''),[pushState,setPushState]=useState('checking');

 const companyById=useMemo(()=>new Map(companies.map(company=>[company.id,company])),[companies]);
 const activeCompanies=useMemo(()=>companies.filter(company=>!company.is_blocked),[companies]);
 const invokeSuperuser=async payload=>{
  const {data,error}=await supabase.functions.invoke('superuser-admin',{body:payload});
  if(error)throw error;
  if(data?.error)throw new Error(data.error);
  return data||{};
 };
 const loadDirectory=useCallback(async()=>{
  setDirectoryLoading(true);setError('');
  try{
   const companyResult=await invokeSuperuser({action:'list_companies'});
   const allCompanies=companyResult.companies||[];
   const activeCompanies=allCompanies.filter(company=>!company.is_blocked);
   const first=await invokeSuperuser({action:'list_users',page:1,perPage:50,query:'',filter:'all'});
   const users=Array.isArray(first.users)?[...first.users]:[];
   const totalPages=Math.max(1,Number(first.totalPages)||1);
   for(let page=2;page<=totalPages;page++){
    const result=await invokeSuperuser({action:'list_users',page,perPage:50,query:'',filter:'all'});
    users.push(...(result.users||[]));
   }
   const activeIds=new Set(activeCompanies.map(company=>company.id));
   const entries=[];
   for(const user of users){
    for(const membership of user.memberships||[]){
     if(!activeIds.has(membership.company_id)||user.is_superuser)continue;
     entries.push({
      key:membership.company_id+':'+user.id,userId:user.id,companyId:membership.company_id,
      name:(membership.full_name||user.full_name||'').trim()||user.email||'Medarbetare',
      email:user.email||'',companyName:membership.company_name||activeCompanies.find(c=>c.id===membership.company_id)?.name||'Företag',
      role:membership.role||'member'
     });
    }
   }
   setCompanies(allCompanies);setDirectory(entries);
  }catch(e){setError('Kunde inte hämta företags- och mottagarlistan: '+(e.message||'Försök igen.'));}
  setDirectoryLoading(false);
 },[]);
 const load=useCallback(async()=>{
  setLoading(true);setError('');
  const {data:rows,error:postError}=await supabase.from('interninfo_posts')
   .select('id,company_id,author_id,title,body,created_at,recipient_user_ids,recipient_scope,send_group_id')
   .order('created_at',{ascending:false}).limit(300);
  if(postError){setError('Kunde inte hämta Superusers Interninfo. Kontrollera att den nya behörighetsmigreringen är installerad. '+postError.message);setPosts([]);setLoading(false);return;}
  const postRows=rows||[];setPosts(postRows);
  const ids=postRows.map(post=>post.id);
  if(ids.length){
   const [{data:readRows,error:readError},{data:fileRows,error:fileError}]=await Promise.all([
    supabase.from('interninfo_reads').select('post_id,user_id,read_at').in('post_id',ids),
    supabase.from('interninfo_attachments').select('id,post_id,company_id,object_path,file_name,mime_type,file_size').in('post_id',ids)
   ]);
   if(readError)setError('Inläggen kunde hämtas, men lässtatus kunde inte hämtas.');
   if(fileError)setError('Bilagor kunde inte hämtas: '+fileError.message);
   setReads(new Set((readRows||[]).filter(row=>row.user_id===session.user.id).map(row=>row.post_id)));
   const receipts={};for(const row of readRows||[])(receipts[row.post_id]??=[]).push(row);setReadReceipts(receipts);
   const grouped={};for(const file of fileRows||[])(grouped[file.post_id]??=[]).push(file);setAttachments(grouped);
  }else{setReads(new Set());setReadReceipts({});setAttachments({});}
  setLoading(false);
 },[session.user.id]);
 useEffect(()=>{loadDirectory();load();},[loadDirectory,load]);
 useEffect(()=>{
  const channel=supabase.channel('interninfo-global-superuser')
   .on('postgres_changes',{event:'*',schema:'public',table:'interninfo_posts'},()=>load())
   .subscribe();
  return()=>{supabase.removeChannel(channel);};
 },[load]);
 useEffect(()=>{
  let alive=true;
  if(!('serviceWorker'in navigator)||!('PushManager'in window)){setPushState('unsupported');return()=>{alive=false};}
  navigator.serviceWorker.register('/sw.js').then(reg=>reg.pushManager.getSubscription()).then(async sub=>{
   if(!sub){if(alive)setPushState('off');return;}
   const {data,error}=await supabase.from('interninfo_push_subscriptions').select('id,company_id').eq('user_id',session.user.id).eq('endpoint',sub.endpoint);
   if(alive)setPushState(!error&&(data||[]).length>0?'on':'off');
  }).catch(()=>{if(alive)setPushState('off');});
  return()=>{alive=false;};
 },[session.user.id,activeCompanies.length]);

 const markRead=async postId=>{
  if(reads.has(postId))return;
  const {error}=await supabase.from('interninfo_reads').upsert({post_id:postId,user_id:session.user.id},{onConflict:'post_id,user_id'});
  if(error){setError('Kunde inte uppdatera lässtatus: '+error.message);return;}
  setReads(old=>new Set([...old,postId]));
 };
 const chooseFiles=e=>{
  const valid=[];
  for(const file of Array.from(e.target.files||[])){
   if(file.size<=0||file.size>MAX_FILE_SIZE){setError(file.name+' är tom eller större än 15 MB.');continue;}
   if(!ALLOWED_TYPES.has(file.type)){setError(file.name+' har en filtyp som inte stöds.');continue;}
   valid.push(file);
  }
  setFiles(old=>[...old,...valid].slice(0,8));e.target.value='';
 };
 const uploadAttachments=async(companyId,postId)=>{
  const failures=[];
  for(const file of files){
   const objectPath=companyId+'/'+postId+'/'+crypto.randomUUID()+'-'+safeName(file.name);
   try{
    await persistInterninfoAttachment({
     createMetadata:()=>supabase.from('interninfo_attachments').insert({post_id:postId,company_id:companyId,object_path:objectPath,file_name:file.name,mime_type:file.type,file_size:file.size}).select('id').single(),
     uploadObject:()=>supabase.storage.from(BUCKET).upload(objectPath,file,{contentType:file.type,upsert:false}),
     removeObject:()=>supabase.storage.from(BUCKET).remove([objectPath]),
     deleteMetadata:id=>supabase.from('interninfo_attachments').delete().eq('id',id).eq('company_id',companyId)
    });
   }catch(e){failures.push(file.name+': '+(e.message||'kunde inte laddas upp.'));}
  }
  return failures;
 };
 const togglePush=async()=>{
  if(!VAPID_PUBLIC_KEY){setError('Pushnotiser är ännu inte konfigurerade för appen.');return;}
  if(!activeCompanies.length){setError('Företagslistan är inte färdigladdad.');return;}
  setBusy(true);setError('');setNotice('');
  try{
   const registration=await navigator.serviceWorker.ready;
   let subscription=await registration.pushManager.getSubscription();
   if(subscription&&pushState==='on'){
    const {error}=await supabase.from('interninfo_push_subscriptions').delete().eq('user_id',session.user.id).eq('endpoint',subscription.endpoint);
    if(error)throw error;
    setPushState('off');setNotice('Globala Interninfo-notiser har stängts av på den här enheten.');
   }else{
    if(!subscription){
     const permission=await Notification.requestPermission();
     if(permission!=='granted')throw new Error('Tillåt notiser i webbläsaren för att aktivera push.');
     subscription=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:vapidBytes(VAPID_PUBLIC_KEY)});
    }
    const json=subscription.toJSON();
    if(!json.endpoint||!json.keys?.p256dh||!json.keys?.auth)throw new Error('Enheten lämnade ofullständiga pushuppgifter.');
    const rows=activeCompanies.map(company=>({company_id:company.id,user_id:session.user.id,endpoint:json.endpoint,p256dh:json.keys.p256dh,auth_secret:json.keys.auth}));
    const {error}=await supabase.from('interninfo_push_subscriptions').upsert(rows,{onConflict:'user_id,company_id,endpoint'});
    if(error)throw error;
    setPushState('on');setNotice('Globala Interninfo-notiser är aktiverade för företagen.');
   }
  }catch(e){setError(e.message||'Kunde inte ändra pushinställningen.');}
  setBusy(false);
 };
 const publish=async e=>{
  e.preventDefault();setBusy(true);setError('');setNotice('');
  const cleanTitle=title.trim(),cleanBody=body.trim();
  if(!cleanTitle){setError('Skriv en rubrik.');setBusy(false);return;}
  if(directoryLoading||!activeCompanies.length){setError('Mottagarlistan är inte färdigladdad.');setBusy(false);return;}
  let targets=[];
  if(recipientMode==='all'){
   targets=activeCompanies.map(company=>({companyId:company.id,companyName:company.name,recipientIds:[],scope:'all'}));
  }else{
   const chosen=directory.filter(entry=>selectedRecipients.includes(entry.key));
   const byCompany=new Map();
   for(const entry of chosen){
    if(!byCompany.has(entry.companyId))byCompany.set(entry.companyId,{companyId:entry.companyId,companyName:entry.companyName,recipientIds:[],scope:'selected'});
    byCompany.get(entry.companyId).recipientIds.push(entry.userId);
   }
   targets=[...byCompany.values()];
  }
  if(!targets.length){setError('Välj minst en mottagare.');setBusy(false);return;}
  const sendGroupId=crypto.randomUUID();
  const failures=[];let published=0,pushSent=0;
  for(const target of targets){
   const {data,error}=await supabase.from('interninfo_posts').insert({
    company_id:target.companyId,author_id:session.user.id,title:cleanTitle,body:cleanBody,send_group_id:sendGroupId,
    recipient_scope:target.scope,recipient_user_ids:target.recipientIds
   }).select('id').single();
   if(error){failures.push(target.companyName+': '+error.message);continue;}
   published++;
   if(files.length)failures.push(...(await uploadAttachments(target.companyId,data.id)).map(message=>target.companyName+' – '+message));
   if(VAPID_PUBLIC_KEY){
    const {data:pushResult,error:pushError}=await supabase.functions.invoke('interninfo-push',{body:{companyId:target.companyId,postId:data.id}});
    if(!pushError&&!pushResult?.error)pushSent+=Number(pushResult?.sent)||0;
   }
  }
  if(published){setTitle('');setBody('');setFiles([]);setSelectedRecipients([]);setRecipientMode('all');setShowCompose(false);}
  setNotice(published+' utskick publicerade'+(pushSent?' · push skickad till '+pushSent+' enheter':'')+'.'+(failures.length?' Några moment misslyckades: '+failures.join(' '):''));
  await load();setBusy(false);
 };
 const openAttachment=async file=>{
  setError('');
  const {data,error}=await supabase.storage.from(BUCKET).createSignedUrl(file.object_path,300);
  if(error||!data?.signedUrl){setError('Kunde inte öppna bilagan: '+(error?.message||'Länk kunde inte skapas.'));return;}
  window.location.assign(data.signedUrl);
 };
 const exportPostsPdf=async()=>{
  try{await downloadReportPdf({companyName:'Samtliga företag',title:'Interninfo – Global Superuser',subtitle:'Samlad information för Global Superuser',sections:posts.map(post=>({title:post.title,rows:[['Företag',companyById.get(post.company_id)?.name||'Företag'],['Publicerat',new Date(post.created_at).toLocaleString('sv-SE')],['Meddelande',post.body||'–'],['Bilagor',(attachments[post.id]||[]).map(file=>file.file_name).join(', ')||'Inga bilagor']]})),filename:'byggkalk-global-interninfo'});}
  catch(e){setError('PDF kunde inte skapas: '+(e.message||'Försök igen.'));}
 };
 const unread=posts.filter(post=>post.author_id!==session.user.id&&!reads.has(post.id)).length;
 const toggleRecipient=key=>setSelectedRecipients(old=>old.includes(key)?old.filter(value=>value!==key):[...old,key]);
 const sortedDirectory=[...directory].sort((a,b)=>a.companyName.localeCompare(b.companyName,'sv')||a.name.localeCompare(b.name,'sv'));
 const groupedPosts=useMemo(()=>{const groups=new Map();for(const post of posts){const id=post.send_group_id||post.id;if(!groups.has(id))groups.set(id,{id,posts:[]});groups.get(id).posts.push(post);}return [...groups.values()].sort((a,b)=>new Date(b.posts[0].created_at)-new Date(a.posts[0].created_at));},[posts]);
 return <div className="tool-content interninfo-page global-interninfo-page">
  <section className="page-heading interninfo-heading">
   <div><div className="eyebrow">BYGGKALK / GLOBAL SYSTEMADMINISTRATION</div><h1><Shield size={25}/> Interninfo</h1><p>Samlad information till och från samtliga företag.</p></div>
   <div className="interninfo-actions"><button className="secondary-btn" onClick={exportPostsPdf} disabled={loading||posts.length===0}><FileText size={15}/> Skapa PDF</button><button className="secondary-btn" onClick={()=>{loadDirectory();load();}} disabled={loading||directoryLoading||busy}><RefreshCw size={15}/> Uppdatera</button><button className="primary-btn" onClick={()=>setShowCompose(value=>!value)}><Plus size={16}/> Ny information</button></div>
  </section>
  <button className="home-back" onClick={onBack}><ArrowLeft size={15}/> Till startsidan</button>
  <div className="interninfo-summary"><b>{posts.length} inlägg</b><span>{unread} olästa för dig</span></div>
  <div className="interninfo-push-settings"><div><b>Pushnotiser</b><small>{pushState==='on'?'Globala Interninfo-notiser aktiverade på den här enheten':pushState==='unsupported'?'Den här webbläsaren stöder inte pushnotiser':!VAPID_PUBLIC_KEY?'Väntar på appens pushkonfiguration':'Få notis när ett företag skickar till Alla eller Endast Superuser'}</small></div>{pushState!=='unsupported'&&<button className="secondary-btn" disabled={busy||pushState==='checking'||!VAPID_PUBLIC_KEY||directoryLoading||!activeCompanies.length} onClick={togglePush}>{pushState==='on'?'Stäng av':'Aktivera'}</button>}</div>
  {notice&&<p className="auth-notice">{notice}</p>}{error&&<p className="auth-error">{error}</p>}
  {showCompose&&<form className="interninfo-compose" onSubmit={publish}>
   <h2>Publicera information</h2>
   <label>Rubrik<input required maxLength="160" value={title} onChange={e=>setTitle(e.target.value)} placeholder="Vad behöver medarbetarna veta?"/></label>
   <label>Meddelande<textarea rows="6" maxLength="12000" value={body} onChange={e=>setBody(e.target.value)} placeholder="Skriv informationen här…"/></label>
   <label>Mottagare<select value={recipientMode} onChange={e=>{setRecipientMode(e.target.value);setSelectedRecipients([]);}}><option value="all">Alla medarbetare i samtliga företag</option><option value="selected">Välj en eller flera medarbetare</option></select></label>
   {recipientMode==='selected'&&<div className="interninfo-recipient-list global-interninfo-recipients">{directoryLoading?<small>Hämtar mottagare…</small>:sortedDirectory.length?sortedDirectory.map(entry=><label key={entry.key}><input type="checkbox" checked={selectedRecipients.includes(entry.key)} onChange={()=>toggleRecipient(entry.key)}/><span>{entry.name}<small>{entry.email}</small></span><small>{entry.companyName}</small></label>):<small>Det finns inga aktiva företagsmedlemmar att välja.</small>}</div>}
   <label className="interninfo-file-picker"><Paperclip size={16}/> Lägg till bilagor<input type="file" multiple onChange={chooseFiles} accept=".jpg,.jpeg,.png,.webp,.gif,.pdf,.doc,.docx,.xls,.xlsx,.txt,.csv"/></label>
   <small>Max 8 filer, 15 MB per fil. Bilagor kopieras till respektive företagsutskick.</small>
   {files.length>0&&<div className="interninfo-selected-files">{files.map((file,index)=><div key={index}><FileText size={14}/><span>{file.name}</span><button type="button" className="icon-button" onClick={()=>setFiles(old=>old.filter((_,i)=>i!==index))} aria-label="Ta bort vald fil"><X size={14}/></button></div>)}</div>}
   <div className="interninfo-compose-actions"><button type="button" className="secondary-btn" onClick={()=>{setShowCompose(false);setFiles([]);}} disabled={busy}>Avbryt</button><button className="primary-btn" disabled={busy||directoryLoading||!title.trim()||(recipientMode==='selected'&&selectedRecipients.length===0)}><Send size={15}/>{busy?'Publicerar…':'Publicera'}</button></div>
   <small>{recipientMode==='all'?'Publiceras till alla medarbetare i alla aktiva företag.':'Publiceras endast till de valda personerna i respektive företag.'}</small>
  </form>}
  {loading?<div className="interninfo-empty">Hämtar all Interninfo…</div>:posts.length===0?<div className="interninfo-empty"><MessageSquare size={30}/><b>Ingen information att visa</b><span>Här visas företagsinlägg som skickats till Alla, meddelanden direkt till Superuser och dina egna utskick.</span></div>:<div className="interninfo-list">{groupedPosts.map(group=>{const post=group.posts[0];const groupUnread=group.posts.some(item=>item.author_id!==session.user.id&&!reads.has(item.id));return <article className={'interninfo-post '+(groupUnread?'is-unread':'')} key={group.id}>
   <div className="interninfo-post-top"><div><span className="interninfo-date"><Clock size={13}/>{new Date(post.created_at).toLocaleString('sv-SE')}</span>{post.author_id===session.user.id?<span className="interninfo-read-status">Skickat av dig</span>:groupUnread&&<span className="interninfo-unread">Oläst</span>}</div></div>
   <h2>{post.title}</h2>{post.body&&<p>{post.body}</p>}
   {group.posts.map(companyPost=>{const companyName=companyById.get(companyPost.company_id)?.name||'Företag';const selected=companyPost.recipient_scope==='selected';const superuser=companyPost.recipient_scope==='superuser';const targets=selected?directory.filter(entry=>(companyPost.recipient_user_ids||[]).includes(entry.userId)&&entry.companyId===companyPost.company_id):superuser?[]:directory.filter(entry=>entry.companyId===companyPost.company_id&&entry.userId!==companyPost.author_id);const validTargets=targets.filter(entry=>entry.userId!==companyPost.author_id);const receipts=readReceipts[companyPost.id]||[];const readIds=new Set(receipts.map(row=>row.user_id));const expanded=!!expandedReceipts[companyPost.id];return <div className="interninfo-global-post-scope" key={companyPost.id}><Users size={14}/><div className="interninfo-admin-receipts"><button type="button" className="interninfo-recipient-toggle" onClick={()=>setExpandedReceipts(old=>({...old,[companyPost.id]:!old[companyPost.id]}))}><span><b>{companyName}</b><small>{superuser?'Endast Global Superuser':validTargets.length+' mottagare · '+validTargets.filter(entry=>readIds.has(entry.userId)).length+' har läst · '+validTargets.filter(entry=>!readIds.has(entry.userId)).length+' olästa'}</small></span><span>{expanded?'Dölj':'Visa mottagare'} {expanded?'−':'+'}</span></button>{expanded&&<div className="interninfo-recipient-details">{superuser?<p>Global Superuser är mottagare av detta meddelande.</p>:validTargets.length===0?<p>Inga mottagare hittades.</p>:validTargets.map(entry=><div key={entry.key}><span>{entry.name}</span><small className={readIds.has(entry.userId)?'is-read':'is-unread'}>{readIds.has(entry.userId)?'Läst':'Inte läst'}</small></div>)}</div>}{(attachments[companyPost.id]||[]).length>0&&<div className="interninfo-attachments">{attachments[companyPost.id].map(file=><button type="button" key={file.id} className="interninfo-attachment" onClick={()=>openAttachment(file)}><FileText size={16}/><span>{file.file_name}<small>{(file.file_size/1024/1024).toFixed(1)} MB</small></span><Download size={15}/></button>)}</div>}</div></div>})}
   {post.author_id!==session.user.id&&group.posts.some(item=>!reads.has(item.id))&&<div className="interninfo-post-foot"><button className="interninfo-mark-read" onClick={()=>Promise.all(group.posts.map(item=>markRead(item.id)))}><Check size={14}/> Markera som läst</button></div>}
  </article>})}</div>}
 </div>;
}