import React,{useEffect,useRef,useState} from 'react';
import {Search,UserPlus,RefreshCw,Shield,Building2,X,ChevronDown,ChevronLeft,Power,Link2,History,Send,Activity,MessageSquare} from 'lucide-react';
import {supabase} from './supabase.js';
import CompanyInsight from './CompanyInsight.jsx';
import { getUserActivityStatus, formatActivityDate } from './userActivity.js';
import { replaceCompanyLogo } from './companyLogoReplacement.js';

const roleLabel={owner:'Ägare',admin:'Administratör',member:'Medarbetare'};
const activityStatusLabel={active:'Aktiv',recent:'Nyligen aktiv',inactive:'Inaktiv',never:'Aldrig inloggad'};
const formatLastSignIn=value=>{
 if(!value)return 'Aldrig inloggad';
 const date=new Date(value), now=new Date();
 const dateKey=d=>[d.getFullYear(),d.getMonth(),d.getDate()].join('-');
 const day=dateKey(date)===dateKey(now)?'Idag':dateKey(date)===dateKey(new Date(now.getFullYear(),now.getMonth(),now.getDate()-1))?'Igår':date.toLocaleDateString('sv-SE',{day:'numeric',month:'short'});
 return day+' '+date.toLocaleTimeString('sv-SE',{hour:'2-digit',minute:'2-digit'});
};
function SuperuserPanelContent({onClose,onEnterCompany}){
 const [users,setUsers]=useState([]),[companies,setCompanies]=useState([]),[query,setQuery]=useState(''),[appliedQuery,setAppliedQuery]=useState(''),[userPage,setUserPage]=useState(1),[userTotal,setUserTotal]=useState(0),[expandedUserId,setExpandedUserId]=useState('');
 const [companyOverview,setCompanyOverview]=useState([]),[selectedOverviewCompanyId,setSelectedOverviewCompanyId]=useState(''),[companyOverviewLoading,setCompanyOverviewLoading]=useState(false),[companyOverviewLoaded,setCompanyOverviewLoaded]=useState(false),[companyOverviewError,setCompanyOverviewError]=useState('');
 const [email,setEmail]=useState(''),[fullName,setFullName]=useState(''),[phone,setPhone]=useState(''),[userFilter,setUserFilter]=useState('all'),[newCompanyName,setNewCompanyName]=useState('');
 const [editingPhoneUserId,setEditingPhoneUserId]=useState(''),[phoneDraft,setPhoneDraft]=useState('');
 const [editingNameUserId,setEditingNameUserId]=useState(''),[nameDraft,setNameDraft]=useState('');
 const [newCompanyDetails,setNewCompanyDetails]=useState({organization_number:'',street_address:'',postal_code:'',city:'',phone:'',email:''});
 const [newCompanyLogo,setNewCompanyLogo]=useState(null),[editingCompanyLogo,setEditingCompanyLogo]=useState(null);
 const [editingCompanyId,setEditingCompanyId]=useState('');
 const [editingCompanyDetails,setEditingCompanyDetails]=useState({name:'',organization_number:'',street_address:'',postal_code:'',city:'',phone:'',email:''});
 const [busy,setBusy]=useState(false),[loading,setLoading]=useState(true),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const [accessLinkBusyUserId,setAccessLinkBusyUserId]=useState('');
 const [companyChoice,setCompanyChoice]=useState(''),[inviteCompany,setInviteCompany]=useState(''),[inviteRole,setInviteRole]=useState('member'),[roleChoice,setRoleChoice]=useState('member');
 const [selected,setSelected]=useState(''),[deleteTarget,setDeleteTarget]=useState(''),[accountActionTarget,setAccountActionTarget]=useState(''),[membershipActionTarget,setMembershipActionTarget]=useState('');
 const [releaseRows,setReleaseRows]=useState([]),[releaseLoading,setReleaseLoading]=useState(true),[releaseError,setReleaseError]=useState('');
 const [presence,setPresence]=useState([]),[presenceLoading,setPresenceLoading]=useState(true),[presenceError,setPresenceError]=useState('');
 const [feedback,setFeedback]=useState([]),[feedbackLoading,setFeedbackLoading]=useState(true),[feedbackError,setFeedbackError]=useState('');
 const presenceRequestInFlight=useRef(false);
 const createCompanyDetailsRef=useRef(null);
 const [version,setVersion]=useState(''),[releaseTitle,setReleaseTitle]=useState(''),[description,setDescription]=useState('');
 const invoke=async(action,values={})=>{
  const {data,error}=await supabase.functions.invoke('superuser-admin',{body:{action,...values}});
  if(error){
   let serverMessage='';
   try{
    const response=error.context;
    const payload=response?.clone?await response.clone().json():null;
    serverMessage=typeof payload?.error==='string'?payload.error:'';
   }catch{}
   throw new Error(serverMessage||data?.error||error.message||'Åtgärden misslyckades.');
  }
  if(data?.error)throw new Error(data.error);
  return data;
 };
 const loadReleases=async()=>{
  setReleaseLoading(true);setReleaseError('');
  const {data,error}=await supabase.from('app_release_notes').select('id,version,title,description,created_at').order('created_at',{ascending:false}).limit(50);
  if(error){setReleaseError(error.message);setReleaseRows([]);}
  else setReleaseRows(Array.isArray(data)?data:[]);
  setReleaseLoading(false);
 };
 const loadFeedback=async()=>{
  setFeedbackLoading(true);setFeedbackError('');
  const {data,error}=await supabase.from('app_feedback').select('id,company_id,user_id,message,created_at').order('created_at',{ascending:false}).limit(100);
  if(error){setFeedbackError(error.message);setFeedback([]);}
  else setFeedback(Array.isArray(data)?data:[]);
  setFeedbackLoading(false);
 };
 const loadPresence=async()=>{
  if(presenceRequestInFlight.current)return;
  presenceRequestInFlight.current=true;
  setPresenceLoading(true);setPresenceError('');
  try{
   const {data,error}=await supabase.functions.invoke('user-presence',{body:{action:'list'}});
   if(error||data?.error)throw new Error(data?.error||error?.message||'Kunde inte hämta närvaro.');
   setPresence(Array.isArray(data.users)?data.users:[]);
  }catch(e){setPresenceError(e?.message||'Okänt fel vid hämtning av närvaro.');setPresence([]);}
  finally{presenceRequestInFlight.current=false;setPresenceLoading(false);}
 };
 useEffect(()=>{loadPresence();const timer=setInterval(loadPresence,15000);return()=>clearInterval(timer);},[]);
 const loadUsers=async(page=userPage,search=appliedQuery,filter=userFilter)=>{
  const data=await invoke('list_users',{page,perPage:25,query:search,filter});
  setUsers(Array.isArray(data.users)?data.users:[]);
  setUserTotal(Number.isFinite(Number(data.total))&&data.total!==undefined?Number(data.total):(Array.isArray(data.users)?data.users.length:0));
  setUserPage(Number(data.page)||page);
  setExpandedUserId('');
 };
 const loadCompanyOverview=async()=>{
  setCompanyOverviewLoading(true);setCompanyOverviewError('');
  try{
   const first=await invoke('list_users',{page:1,perPage:50,query:'',filter:'all'});
   const allUsers=Array.isArray(first.users)?[...first.users]:[];
   const totalPages=Math.max(1,Number(first.totalPages)||1);
   for(let page=2;page<=totalPages;page++){
    const result=await invoke('list_users',{page,perPage:50,query:'',filter:'all'});
    if(Array.isArray(result.users))allUsers.push(...result.users);
   }
   const grouped=companies.map(company=>{
    const members=allUsers.flatMap(user=>(user.memberships||[]).filter(m=>m.company_id===company.id).map(m=>({
     id:user.id,full_name:m.full_name||user.full_name||'',email:user.email||'',role:m.role,
     banned_until:user.banned_until||null,last_sign_in_at:user.last_sign_in_at||null,last_activity_at:user.last_activity_at||null,is_superuser:Boolean(user.is_superuser)
    }))).sort((a,b)=>(a.full_name||a.email).localeCompare(b.full_name||b.email,'sv'));
    return {...company,members};
   });
   setCompanyOverview(grouped);setCompanyOverviewLoaded(true);
  }catch(e){setCompanyOverviewError(e?.message||'Kunde inte hämta företagsöversikten.');}
  finally{setCompanyOverviewLoading(false);}
 };
 const load=async()=>{
  setLoading(true);setError('');
  try{const [,companyData]=await Promise.all([loadUsers(1,appliedQuery,userFilter),invoke('list_companies')]);setCompanies(Array.isArray(companyData.companies)?companyData.companies:[]);}
  catch(e){setError(e.message);}
  setLoading(false);
  await Promise.all([loadReleases(),loadPresence(),loadFeedback()]);
 };
 useEffect(()=>{load();},[]);
 const applyUserSearch=async event=>{
  event.preventDefault();setLoading(true);setError('');setAppliedQuery(query.trim());setUserPage(1);
  try{await loadUsers(1,query.trim(),userFilter);}catch(e){setError(e.message);}
  setLoading(false);
 };
 const changeUserFilter=async filter=>{
  setUserFilter(filter);setUserPage(1);setLoading(true);setError('');
  try{await loadUsers(1,appliedQuery,filter);}catch(e){setError(e.message);}
  setLoading(false);
 };
 const changeUserPage=async page=>{
  setLoading(true);setError('');
  try{await loadUsers(page,appliedQuery,userFilter);}catch(e){setError(e.message);}
  setLoading(false);
 };
 const totalUserPages=Math.max(1,Math.ceil(userTotal/25));
 const act=async(action,values,success)=>{
  setBusy(true);setError('');setNotice('');
  try{const result=await invoke(action,values);setNotice(success);await load();setBusy(false);return result;}
  catch(e){setError(e.message);setBusy(false);return false;}
 };
 const invite=async e=>{e.preventDefault();if(!inviteCompany)return;const selectedRole=inviteRole;await act('invite_user',{email:email.trim(),fullName:fullName.trim(),phone:phone.trim(),companyId:inviteCompany,role:selectedRole},'Inbjudan skickad och kopplad till företaget som '+roleLabel[selectedRole].toLowerCase()+'.');setEmail('');setFullName('');setPhone('');};
 const saveUserPhone=async user=>{const value=phoneDraft.trim();if(value.length>40||(value&&!/^[+0-9() .-]+$/.test(value)))return;const result=await act('update_user',{userId:user.id,phone:value},'Telefonnumret har uppdaterats.');if(result){setEditingPhoneUserId('');setPhoneDraft('');}};
 const saveUserName=async user=>{const value=nameDraft.trim();if(!value||value.length>120){setError('Ange ett namn på högst 120 tecken.');return;}const result=await act('update_user',{userId:user.id,fullName:value},'Kontonamnet har uppdaterats.');if(result){setEditingNameUserId('');setNameDraft('');}};
 const uploadCompanyLogo=async(companyId,file)=>{
  if(!file)return '';
  if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw new Error('Välj en logotyp i JPG, PNG eller WebP.');
  if(file.size>5*1024*1024)throw new Error('Logotypen får vara högst 5 MB.');
  const extension=file.type==='image/png'?'png':file.type==='image/webp'?'webp':'jpg';
  const path=companyId+'/logo-'+Date.now()+'-'+Math.random().toString(36).slice(2,8)+'.'+extension;
  const {error}=await supabase.storage.from('company-logos').upload(path,file,{upsert:true,contentType:file.type,cacheControl:'0'});
  if(error)throw new Error('Logotypen kunde inte laddas upp: '+error.message);
  return path;
 };
 const createCompany=async e=>{
  e.preventDefault();const name=newCompanyName.trim();if(!name)return;
  const created=await act('create_company',{companyName:name,...Object.fromEntries(Object.entries(newCompanyDetails).map(([k,v])=>[k,v.trim()]))},'Företaget har skapats med företagsuppgifterna.');
  if(!created)return;
  try{
   if(newCompanyLogo){const logo_path=await uploadCompanyLogo(created.company.id,newCompanyLogo);await invoke('update_company',{companyId:created.company.id,name,...Object.fromEntries(Object.entries(newCompanyDetails).map(([k,v])=>[k,v.trim()])),logo_path});await load();}
   setNewCompanyName('');setNewCompanyLogo(null);setNewCompanyDetails({organization_number:'',street_address:'',postal_code:'',city:'',phone:'',email:''});
   if(createCompanyDetailsRef.current)createCompanyDetailsRef.current.open=false;
  }catch(error){setError(error.message||'Företaget skapades, men logotypen kunde inte kopplas.');}
 };
 const startEditCompany=company=>{setEditingCompanyId(company.id);setEditingCompanyDetails({name:company.name||'',organization_number:company.organization_number||'',street_address:company.street_address||'',postal_code:company.postal_code||'',city:company.city||'',phone:company.phone||'',email:company.email||'',logo_path:company.logo_path||''});setEditingCompanyLogo(null);};
 const saveCompany=async e=>{
  e.preventDefault();
  if(!editingCompanyId||busy)return;
  setBusy(true);setError('');setNotice('');
  try{
   const previousLogoPath=editingCompanyDetails.logo_path||companies.find(company=>company.id===editingCompanyId)?.logo_path||'';
   const updateCompany=async logo_path=>{
    const result=await invoke('update_company',{
     companyId:editingCompanyId,
     ...Object.fromEntries(Object.entries(editingCompanyDetails).filter(([k])=>k!=='logo_path').map(([k,v])=>[k,v.trim()])),
     logo_path
    });
    if(!result?.success||!result.company)throw new Error('Servern bekräftade inte att företagsuppgifterna sparades.');
    return result;
   };
   let result,cleanupError=null;
   if(editingCompanyLogo){
    const replacement=await replaceCompanyLogo({
     companyId:editingCompanyId,
     file:editingCompanyLogo,
     previousPath:previousLogoPath,
     uploadLogo:uploadCompanyLogo,
     updateCompany,
     removeLogo:path=>supabase.storage.from('company-logos').remove([path])
    });
    result=replacement.updated;
    cleanupError=replacement.cleanupError;
   }else{
    result=await updateCompany(previousLogoPath);
   }
   setCompanies(current=>current.map(company=>company.id===editingCompanyId?{...company,...result.company}:company));
   setEditingCompanyId('');setEditingCompanyLogo(null);
   setNotice(cleanupError
    ? 'Företagsuppgifterna och den nya logotypen har sparats, men den gamla logotypfilen kunde inte raderas: '+(cleanupError.message||cleanupError)
    : 'Företagsuppgifterna har uppdaterats.');
  }catch(error){
   setError(error.message||'Företaget kunde inte uppdateras.');
  }finally{
   setBusy(false);
  }
 };
 const toggleCompanyBlock=async company=>{
  const blocked=Boolean(company.is_blocked);
  let reason='';
  if(blocked){if(!window.confirm(`Häv spärren för ${company.name}? Företagets tidigare användare och data blir tillgängliga igen.`))return;}
  else{
   reason=window.prompt(`Ange orsak till att ${company.name} spärras (visas för företagets användare):`,'');
   if(reason===null)return;
   reason=reason.trim();
   if(!reason){setError('Du måste ange en orsak innan företaget spärras.');return;}
   if(reason.length>500){setError('Orsaken får vara högst 500 tecken.');return;}
   if(!window.confirm(`Spärra ${company.name}? Företagets användare förlorar åtkomst till företagets data tills spärren hävs. Inget raderas.`))return;
  }
  await act('set_company_block',{companyId:company.id,blocked:!blocked,reason},blocked?'Företagets spärr har hävts.':'Företaget har spärrats.');
 };

 const addMembership=async e=>{e.preventDefault();if(!selected||!companyChoice)return;const saved=await act('set_membership',{userId:selected,companyId:companyChoice,role:roleChoice},'Användaren har flyttats. Den nya företagskopplingen är aktiv och tidigare företagskopplingar är borttagna.');if(saved){setSelected('');setCompanyChoice('');setRoleChoice('member');}};
 const sendPersonalAccessLink=async user=>{
  if(!user?.id||!user.email||accessLinkBusyUserId||busy)return;
  if(!window.confirm('Skicka en personlig återställningslänk till '+user.email+'? Länken skickas till kontots redan registrerade e-postadress.'))return;
  setAccessLinkBusyUserId(user.id);setError('');setNotice('');
  try{
   const {data,error:invokeError}=await supabase.functions.invoke('superuser-member-access-link',{body:{userId:user.id}});
   if(invokeError||data?.error||!data?.success)throw new Error(data?.error||invokeError?.message||'Länken kunde inte skickas.');
   setNotice('En personlig återställningslänk har skickats till '+user.email+'.');
  }catch(e){setError(e?.message||'Länken kunde inte skickas.');}
  finally{setAccessLinkBusyUserId('');}
 };
 const toggle=async user=>{const banned=Boolean(user.banned_until&&new Date(user.banned_until)>new Date());await act('set_ban',{userId:user.id,ban:!banned},banned?'Kontot har aktiverats.':'Kontot har inaktiverats.');};
 const removeMembership=async(user,membership)=>{if(!user||!membership)return;const removed=await act('remove_membership',{userId:user.id,companyId:membership.company_id},'Företagskopplingen har tagits bort.');if(removed)setDeleteTarget('');};
 const removeUser=async user=>{if(!user||user.is_superuser||(user.memberships||[]).length)return;const removed=await act('delete_user',{userId:user.id},'Användarkontot har raderats.');if(removed)setDeleteTarget('');};
 const publishRelease=async e=>{
  e.preventDefault();setBusy(true);setError('');setNotice('');setReleaseError('');
  try{
   const cleanVersion=version.trim(),cleanTitle=releaseTitle.trim(),cleanDescription=description.trim();
   if(!cleanVersion||!cleanTitle)throw new Error('Fyll i både versionsnummer och rubrik.');
   await invoke('publish_release',{version:cleanVersion,title:cleanTitle,description:cleanDescription});
   setNotice('Versionsposten har publicerats.');
   setVersion('');setReleaseTitle('');setDescription('');
   await loadReleases();
  }catch(e){setError(e.message||'Kunde inte publicera versionsposten.');}
  setBusy(false);
 };
 return <div className="modal-backdrop" onClick={onClose}><section className="admin-modal superuser-modal" onClick={e=>e.stopPropagation()}>
  <header className="modal-head"><div><span className="eyebrow">GLOBAL SYSTEMADMINISTRATION</span><h2><Shield size={20}/> Superuser</h2><p>Hantera konton, företagskopplingar och ByggKalks globala versionshistorik.</p></div><button className="icon-button" onClick={onClose}><X/></button></header>
  <section className="superuser-overview" aria-label="Systemöversikt"><article><span>Företag</span><strong>{companies.length}</strong><small>Registrerade företag</small></article><article><span>Användarkonton</span><strong>{users.length}</strong><small>Samtliga konton</small></article><article><span>Aktiva konton</span><strong>{users.filter(user=>!(user.banned_until&&new Date(user.banned_until)>new Date())).length}</strong><small>Kan logga in</small></article><article><span>Inaktiverade</span><strong>{users.filter(user=>Boolean(user.banned_until&&new Date(user.banned_until)>new Date())).length}</strong><small>Spärrade konton</small></article></section>
  <section className="admin-status presence-section"><div className="admin-section-title"><Activity size={18}/><b>Inloggade användare</b><button className="icon-button" onClick={loadPresence} disabled={presenceLoading} title="Uppdatera närvaro"><RefreshCw size={16}/></button></div>
   <p className="members-note">Aktiva användare uppdateras löpande. Efter utloggning eller två minuters inaktivitet tas personen bort från listan. Nyligen utloggade kan visas som ”Nyligen aktiv” under den perioden.</p>
   {presenceLoading?<p>Hämtar närvaro…</p>:presence.length===0?<p>Ingen användare har varit aktiv de senaste två minuterna.</p>:presence.map(user=><article className="release-row presence-row" key={user.id}><div className="superuser-user-head"><div><b>{user.full_name||user.email||user.user_id}</b><small>{user.email} · {user.company_name}</small></div><span className={user.status==='active'?'presence-active':'presence-recent'}>{user.status==='active'?'Inloggad':'Nyligen aktiv'}</span></div><small>Senaste aktivitet: {formatActivityDate(user.last_activity_at)}</small></article>)}
   {presenceError&&<p className="auth-error">Närvarolistan kunde inte hämtas: {presenceError}</p>}
  </section>
  <details ref={createCompanyDetailsRef} className="admin-collapsible"><summary><span><Building2 size={18}/> Skapa nytt företag</span><small>Registrera företag och grunduppgifter i ByggKalk</small></summary><form className="member-invite-form company-profile-form" onSubmit={createCompany}>
   <label>Företagsnamn<input required value={newCompanyName} onChange={e=>setNewCompanyName(e.target.value)} maxLength="160" placeholder="Företagets namn"/></label>
   <label>Organisationsnummer<input value={newCompanyDetails.organization_number} onChange={e=>setNewCompanyDetails(p=>({...p,organization_number:e.target.value}))}/></label>
   <label>Adress<input value={newCompanyDetails.street_address} onChange={e=>setNewCompanyDetails(p=>({...p,street_address:e.target.value}))}/></label>
   <div className="field-grid"><label>Postnummer<input value={newCompanyDetails.postal_code} onChange={e=>setNewCompanyDetails(p=>({...p,postal_code:e.target.value}))}/></label><label>Ort<input value={newCompanyDetails.city} onChange={e=>setNewCompanyDetails(p=>({...p,city:e.target.value}))}/></label></div>
   <div className="field-grid"><label>Telefon<input type="tel" value={newCompanyDetails.phone} onChange={e=>setNewCompanyDetails(p=>({...p,phone:e.target.value}))}/></label><label>E-post<input type="email" value={newCompanyDetails.email} onChange={e=>setNewCompanyDetails(p=>({...p,email:e.target.value}))}/></label></div>
   <label>Företagslogotyp (JPG, PNG eller WebP, max 5 MB)<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>setNewCompanyLogo(e.target.files?.[0]||null)}/></label>
   {newCompanyLogo&&<small>Vald logotyp: {newCompanyLogo.name}</small>}
   <button className="auth-primary" disabled={busy||!newCompanyName.trim()}><Building2 size={16}/> Spara företag</button>
  </form></details>
  <CompanyInsight companies={companies} onEnterCompany={onEnterCompany}/>
  <details className="admin-collapsible" onToggle={event=>{if(event.currentTarget.open&&!companyOverviewLoaded&&!companyOverviewLoading)loadCompanyOverview();}}><summary><span><Building2 size={18}/> Företagsöversikt</span><small>Alla företag och deras kopplade användare – endast läsning</small></summary><section className="admin-history"><div className="admin-section-title"><b>Företag och användare</b><button type="button" className="icon-button" onClick={loadCompanyOverview} disabled={companyOverviewLoading} title="Uppdatera översikten"><RefreshCw size={16}/></button></div><p className="members-note">En samlad, skrivskyddad översikt. Här visas varje företag med samtliga kopplade användare, deras företagsroll och kontostatus.</p>{companyOverviewLoading?<p>Hämtar företag och användare…</p>:companyOverviewError?<p className="auth-error">{companyOverviewError}</p>:!companyOverviewLoaded?<p>Öppna översikten för att hämta uppgifterna.</p>:companyOverview.length===0?<p>Inga företag finns registrerade.</p>:(()=>{const selectedCompany=companyOverview.find(company=>company.id===selectedOverviewCompanyId);return selectedCompany?<div className="company-inspection-detail"><button type="button" className="secondary-btn" onClick={()=>setSelectedOverviewCompanyId('')}><ChevronLeft size={16}/> Tillbaka till företagslistan</button><article className="release-row" style={{marginTop:14,padding:16,border:'1px solid #55585c',borderRadius:12}}><div className="superuser-user-head"><div><span className="eyebrow">FÖRETAG</span><h3 style={{margin:'6px 0',fontSize:22}}>{selectedCompany.name}</h3><small>{selectedCompany.members.length} {selectedCompany.members.length===1?'användare':'användare'} · {selectedCompany.is_blocked?'Företaget är spärrat':'Företaget är aktivt'}</small></div><span className={selectedCompany.is_blocked?'presence-recent':'presence-active'}>{selectedCompany.is_blocked?'Spärrat':'Aktivt'}</span></div></article><div className="admin-section-title" style={{marginTop:20}}><b>Användare knutna till {selectedCompany.name}</b><span>{selectedCompany.members.length}</span></div>{selectedCompany.members.length===0?<p className="superuser-no-membership">Inga användare är kopplade till företaget.</p>:selectedCompany.members.map(member=>{const disabled=Boolean(member.banned_until&&new Date(member.banned_until)>new Date());return <article className="release-row" key={selectedCompany.id+':'+member.id} style={{marginTop:8,padding:14,border:'1px solid #414448',borderRadius:10}}><div className="superuser-user-head"><div><b>{member.full_name||member.email||'Namnlöst konto'}</b><small>{member.email}{member.is_superuser?' · Global superuser':''}</small><small>Företagsroll: {roleLabel[member.role]||member.role}</small></div><span className={disabled?'presence-recent':'presence-active'}>{disabled?'Inaktiverat konto':'Aktivt konto'}</span></div></article>;})}</div>:<div className="company-inspection-list">{companyOverview.map(company=><button type="button" key={company.id} className="release-row" onClick={()=>setSelectedOverviewCompanyId(company.id)} style={{width:'100%',display:'block',textAlign:'left',marginTop:10,padding:18,border:'1px solid #55585c',borderRadius:10,background:'#202225',color:'inherit',cursor:'pointer'}}><div className="superuser-user-head"><div><b style={{fontSize:16}}>{company.name}</b><small>{company.members.length} {company.members.length===1?'användare':'användare'}</small></div><span className={company.is_blocked?'presence-recent':'presence-active'}>{company.is_blocked?'Spärrat':'Aktivt'}</span></div></button>)}</div>;})()}</section></details>
  <details className="admin-collapsible"><summary><span><Building2 size={18}/> Hantera befintliga företag ({companies.length})</span><small>Företagsuppgifter och tillfällig åtkomstspärr</small></summary><section className="admin-history">
   {companies.length===0?<p>Inga företag finns registrerade.</p>:companies.map(company=><article className="release-row" key={company.id}>
    <div className="superuser-user-head"><div><b>{company.name}</b><small>{[company.street_address,company.postal_code,company.city].filter(Boolean).join(', ')||'Ingen adress registrerad'} · {company.phone||'Inget telefonnummer'}</small><small>{company.is_blocked?`SPÄRRAT${company.blocked_at?` · sedan ${new Date(company.blocked_at).toLocaleString('sv-SE')}`:''}`:'Aktivt företag'}</small>{company.is_blocked&&company.blocked_reason&&<small>Orsak: {company.blocked_reason}</small>}</div><div className="field-grid"><button type="button" className="secondary-btn" disabled={busy} onClick={()=>toggleCompanyBlock(company)}>{company.is_blocked?'Häv spärr':'Spärra företag'}</button><button type="button" className="secondary-btn" disabled={busy} onClick={()=>startEditCompany(company)}>Redigera</button></div></div>
    {editingCompanyId===company.id&&<form className="member-invite-form company-profile-form" onSubmit={saveCompany}>
     <label>Företagsnamn<input required maxLength="160" value={editingCompanyDetails.name} onChange={e=>setEditingCompanyDetails(p=>({...p,name:e.target.value}))}/></label>
     <label>Organisationsnummer<input maxLength="32" value={editingCompanyDetails.organization_number} onChange={e=>setEditingCompanyDetails(p=>({...p,organization_number:e.target.value}))}/></label>
     <label>Adress<input maxLength="200" value={editingCompanyDetails.street_address} onChange={e=>setEditingCompanyDetails(p=>({...p,street_address:e.target.value}))}/></label>
     <div className="field-grid"><label>Postnummer<input maxLength="20" value={editingCompanyDetails.postal_code} onChange={e=>setEditingCompanyDetails(p=>({...p,postal_code:e.target.value}))}/></label><label>Ort<input maxLength="100" value={editingCompanyDetails.city} onChange={e=>setEditingCompanyDetails(p=>({...p,city:e.target.value}))}/></label></div>
     <div className="field-grid"><label>Telefon<input type="tel" maxLength="40" value={editingCompanyDetails.phone} onChange={e=>setEditingCompanyDetails(p=>({...p,phone:e.target.value}))}/></label><label>E-post<input type="email" maxLength="254" value={editingCompanyDetails.email} onChange={e=>setEditingCompanyDetails(p=>({...p,email:e.target.value}))}/></label></div>
     <label>Företagslogotyp (JPG, PNG eller WebP, max 5 MB)<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>setEditingCompanyLogo(e.target.files?.[0]||null)}/></label>
     {editingCompanyDetails.logo_path&&<small>En logotyp är kopplad till företaget. Välj en ny fil för att byta.</small>}
     {editingCompanyLogo&&<small>Ny logotyp vald: {editingCompanyLogo.name}</small>}
     <div className="field-grid"><button className="auth-primary" disabled={busy||!editingCompanyDetails.name.trim()}><Building2 size={16}/> Spara ändringar</button><button type="button" className="secondary-btn" disabled={busy} onClick={()=>setEditingCompanyId('')}>Avbryt</button></div>
    </form>}
   </article>)}
  </section></details>
  <details className="admin-collapsible"><summary><span><UserPlus size={18}/> Bjud in användare till företag</span><small>Välj företagsroll vid inbjudan</small></summary><form className="member-invite-form" onSubmit={invite}><label>Företag<select required value={inviteCompany} onChange={e=>setInviteCompany(e.target.value)}><option value="">Välj företag</option>{companies.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label><label>Roll<select required value={inviteRole} onChange={e=>setInviteRole(e.target.value)}><option value="member">Medarbetare</option><option value="admin">Administratör</option></select></label><label>Namn<input value={fullName} onChange={e=>setFullName(e.target.value)} maxLength="120" placeholder="För- och efternamn"/></label><label>Telefonnummer (frivilligt)<input type="tel" value={phone} onChange={e=>setPhone(e.target.value)} maxLength="40" placeholder="+46 …"/></label><label>E-post<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="namn@foretag.se"/></label><button className="auth-primary" disabled={busy||!email.trim()||!inviteCompany}><UserPlus size={16}/> Skicka inbjudan</button></form></details>
  <details className="admin-collapsible"><summary><span><History size={18}/> Versionshistorik</span><small>Senast publicerade uppdateringar</small></summary><section className="admin-history"><div className="admin-section-title"><b>Senast publicerat</b><button className="icon-button" onClick={loadReleases} disabled={releaseLoading||busy} title="Uppdatera"><RefreshCw size={16}/></button></div>{releaseLoading?<p>Hämtar versionshistorik…</p>:releaseRows.length?releaseRows.map(row=><article className="release-row" key={row.id}><div><b>Version {row.version} · {row.title}</b><small>{row.created_at?new Date(row.created_at).toLocaleDateString('sv-SE'):'Datum saknas'}</small></div><p>{row.description||'Ingen beskrivning.'}</p></article>):<p>Det finns ännu inga publicerade versionsposter.</p>}{releaseError&&<p className="auth-error">Kunde inte läsa versionshistoriken: {releaseError}</p>}</section></details>
  <details className="admin-collapsible"><summary><span><Building2 size={18}/> Användarkonton ({userTotal})</span><small>Sök och öppna ett konto för hantering</small></summary><section className="admin-history">
   <div className="admin-section-title"><b>Användarkatalog</b><button className="icon-button" onClick={()=>loadUsers(userPage,appliedQuery,userFilter).catch(e=>setError(e.message))} disabled={loading||busy} title="Uppdatera"><RefreshCw size={16}/></button></div>
   <form className="superuser-catalog-search" onSubmit={applyUserSearch}><div className="search-box"><Search size={16}/><input placeholder="Sök namn, e-post eller företag" value={query} onChange={e=>setQuery(e.target.value)}/></div><button type="submit" className="secondary-btn" disabled={loading}>Sök</button></form>
   <div className="superuser-filter-row">
    <button type="button" className={userFilter==='all'?'is-selected':''} onClick={()=>changeUserFilter('all')}>Alla</button>
    <button type="button" className={userFilter==='active'?'is-selected':''} onClick={()=>changeUserFilter('active')}>Aktiva konton</button>
    <button type="button" className={userFilter==='disabled'?'is-selected':''} onClick={()=>changeUserFilter('disabled')}>Spärrade konton</button>
    <button type="button" className={userFilter==='unassigned'?'is-selected':''} onClick={()=>changeUserFilter('unassigned')}>Utan företag</button>
   </div>
   {loading?<p>Hämtar användare…</p>:users.length===0?<p>Inga användare matchar sökningen.</p>:<div className="superuser-user-list">
    {users.map(user=>{
     const banned=Boolean(user.banned_until&&new Date(user.banned_until)>new Date());
     const displayName=user.full_name||'Namnlöst konto';
     const accountLabel=user.email||displayName;
     const companySummary=(user.memberships||[]).length?user.memberships.map(m=>m.company_name||'Okänt företag').join(', '):'Inget företag';
     const isExpanded=expandedUserId===user.id;
     const isCurrentlyActive=presence.some(row=>row.user_id===user.id&&row.status==='active');
     const activityStatus=getUserActivityStatus(user,{isActive:isCurrentlyActive});
     return <div className="superuser-user-entry" key={user.id}>
      <button type="button" className={'superuser-user-compact-row'+(isExpanded?' is-expanded':'')} aria-expanded={isExpanded} onClick={()=>{setExpandedUserId(isExpanded?'':user.id);setSelected('');setAccountActionTarget('');setDeleteTarget('');setMembershipActionTarget('');}}>
       <span className="superuser-compact-avatar">{displayName.slice(0,1).toUpperCase()}</span>
       <span className="superuser-compact-main">
        <b>{displayName}{user.is_superuser?' · Global Superuser':''}</b>
        <span>{user.email||'Ingen e-postadress registrerad'}</span>
        <small>{companySummary}{(user.memberships||[]).length?' · '+user.memberships.map(m=>roleLabel[m.role]||m.role).join(', '):''}</small>
       </span>
       <span className="superuser-compact-meta">
        <span className={'user-activity-status is-'+activityStatus}>{activityStatusLabel[activityStatus]}</span>
        <span className={banned?'superuser-account-status is-disabled':'superuser-account-status'}>{banned?'Konto inaktiverat':'Konto aktivt'}</span>
        <small>Senaste aktivitet</small>
        <b>{formatActivityDate(user.last_activity_at)}</b>
        <small>Senast inloggad</small>
        <b>{formatLastSignIn(user.last_sign_in_at)}</b>
       </span>
       <span className="superuser-compact-chevron"><ChevronDown size={16}/></span>
      </button>
      {isExpanded&&<article className="superuser-account-card superuser-account-detail">
       <button type="button" className="superuser-detail-close" onClick={()=>setExpandedUserId('')}><ChevronDown size={15}/> Tillbaka till användarlistan</button>
       <header className="superuser-account-card-head">
        <div className="superuser-account-identity">
         <span className="superuser-account-avatar" aria-hidden="true">{displayName.slice(0,1).toUpperCase()}</span>
         <div className="superuser-account-details">
          {editingNameUserId===user.id?<div className="member-name-edit"><input type="text" aria-label="Kontonamn" value={nameDraft} maxLength="120" onChange={e=>setNameDraft(e.target.value)} placeholder="För- och efternamn"/><button type="button" className="secondary-btn" disabled={busy} onClick={()=>saveUserName(user)}>Spara namn</button><button type="button" className="secondary-btn" disabled={busy} onClick={()=>setEditingNameUserId('')}>Avbryt</button></div>:<><b>{displayName}</b><button type="button" className="secondary-btn" disabled={busy} onClick={()=>{setEditingNameUserId(user.id);setNameDraft(user.full_name||'');}}>Ändra namn</button></>}
          {user.is_superuser&&<span className="superuser-account-role">Global Superuser</span>}
          <span className="superuser-account-email">{user.email||'Ingen e-postadress registrerad'}</span>
          {editingPhoneUserId===user.id?<div className="member-name-edit"><input type="tel" aria-label="Telefonnummer" value={phoneDraft} maxLength="40" onChange={e=>setPhoneDraft(e.target.value)} placeholder="Telefonnummer"/><button type="button" className="secondary-btn" disabled={busy} onClick={()=>saveUserPhone(user)}>Spara</button><button type="button" className="secondary-btn" disabled={busy} onClick={()=>setEditingPhoneUserId('')}>Avbryt</button></div>:<><span className="superuser-account-email">{user.phone?<a href={"tel:"+user.phone}>{user.phone}</a>:"Inget telefonnummer registrerat"}</span><button type="button" className="secondary-btn" disabled={busy} onClick={()=>{setEditingPhoneUserId(user.id);setPhoneDraft(user.phone||'');}}>Ändra telefonnummer</button></>}
          <span className={banned?'superuser-account-status is-disabled':'superuser-account-status'}>{banned?'Inaktiverat konto':'Aktivt konto'}</span>
          <span className={'user-activity-status is-'+activityStatus}>Användarstatus: {activityStatusLabel[activityStatus]}</span>
          <small>Senaste aktivitet: {formatActivityDate(user.last_activity_at)}</small>
          <small>Senast inloggad: {formatLastSignIn(user.last_sign_in_at)}</small>
         </div>
        </div>
       </header>
       <section className="superuser-account-actions-block" aria-label={'Kontoåtgärder för '+accountLabel}>
        <b className="superuser-subsection-label">Kontoåtgärder</b>
        <div className="superuser-account-actions">
         <button type="button" className="secondary-btn" disabled={busy||user.is_superuser} onClick={()=>{setAccountActionTarget(accountActionTarget===user.id?'':user.id);setDeleteTarget('');setMembershipActionTarget('');}}><Power size={14}/>{banned?'Aktivera konto':'Inaktivera konto'}</button>
         <button type="button" className="secondary-btn" disabled={busy||!!accessLinkBusyUserId||!user.email} onClick={()=>sendPersonalAccessLink(user)}><Link2 size={14}/>{accessLinkBusyUserId===user.id?'Skickar länk…':'Skicka personlig länk'}</button>
         <button type="button" className="danger-btn" disabled={busy||user.is_superuser||(user.memberships||[]).length>0} onClick={()=>{setDeleteTarget(deleteTarget===user.id?'':user.id);setAccountActionTarget('');setMembershipActionTarget('');}}>Radera konto</button>
        </div>
        {accountActionTarget===user.id&&<div className="superuser-inline-confirm">
         <b>{banned?'Aktivera':'Inaktivera'} kontot för {accountLabel}?</b>
         <p>{banned?'Användaren får åter möjlighet att logga in.':'Användaren kommer inte längre att kunna logga in.'}</p>
         <div><button type="button" className="secondary-btn" disabled={busy} onClick={async()=>{await toggle(user);setAccountActionTarget('');}}>{banned?'Ja, aktivera kontot':'Ja, inaktivera kontot'}</button><button type="button" className="secondary-btn" disabled={busy} onClick={()=>setAccountActionTarget('')}>Avbryt</button></div>
        </div>}
        {deleteTarget===user.id&&<div className="superuser-inline-confirm is-danger">
         <b>Radera kontot för {accountLabel} permanent?</b>
         <p>Kontot tas bort från ByggKalk. Åtgärden kan inte ångras.</p>
         <div><button type="button" className="danger-btn" disabled={busy} onClick={()=>removeUser(user)}>Ja, radera kontot</button><button type="button" className="secondary-btn" disabled={busy} onClick={()=>setDeleteTarget('')}>Avbryt</button></div>
        </div>}
        {(user.memberships||[]).length>0&&<small className="superuser-account-delete-hint">Kontot kan raderas först när alla företagskopplingar har tagits bort.</small>}
       </section>
       <section className="superuser-account-memberships" aria-label={'Företagskopplingar för '+accountLabel}>
        <b className="superuser-subsection-label">Företagskopplingar <span>{(user.memberships||[]).length}</span></b>
        {(user.memberships||[]).length===0?<p className="superuser-no-membership">Ingen företagskoppling.</p>:user.memberships.map(m=>{
         const membershipKey=user.id+':'+m.company_id;
         const companyName=m.company_name||'Okänt företag';
         return <div className="superuser-membership-card" key={m.company_id}>
          <div><b>{companyName}</b><small>{roleLabel[m.role]||m.role}{m.role==='owner'?' · Ägare':''}</small></div>
          {m.role!=='owner'&&<button type="button" className="membership-remove-btn" disabled={busy} onClick={()=>{setMembershipActionTarget(membershipActionTarget===membershipKey?'':membershipKey);setAccountActionTarget('');setDeleteTarget('');}}>Koppla bort</button>}
          {membershipActionTarget===membershipKey&&<div className="superuser-inline-confirm is-danger">
           <b>Koppla bort {displayName} från {companyName}?</b>
           <p>Användaren förlorar sin koppling till detta företag.</p>
           <div><button type="button" className="danger-btn" disabled={busy} onClick={async()=>{await removeMembership(user,m);setMembershipActionTarget('');}}>Ja, koppla bort</button><button type="button" className="secondary-btn" disabled={busy} onClick={()=>setMembershipActionTarget('')}>Avbryt</button></div>
          </div>}
         </div>;
        })}
       </section>
       <section className="superuser-account-move">
        <button type="button" className="secondary-btn" disabled={busy} onClick={()=>{setSelected(selected===user.id?'':user.id);setCompanyChoice('');setRoleChoice('member');setAccountActionTarget('');setDeleteTarget('');setMembershipActionTarget('');}}><Building2 size={14}/>{selected===user.id?'Stäng företagsbyte':'Flytta till annat företag'}</button>
        {selected===user.id&&<form className="member-invite-form" onSubmit={addMembership}>
         <p className="superuser-move-warning">Detta ersätter användarens nuvarande företagskopplingar med den nya kopplingen.</p>
         <label>Nytt företag<select required value={companyChoice} onChange={e=>setCompanyChoice(e.target.value)}><option value="">Välj företag</option>{companies.map(company=><option key={company.id} value={company.id}>{company.name}</option>)}</select></label>
         <label>Roll<select value={roleChoice} onChange={e=>setRoleChoice(e.target.value)}><option value="member">Medarbetare</option><option value="admin">Administratör</option></select></label>
         <button className="auth-primary" disabled={busy||!companyChoice}><Link2 size={15}/> Bekräfta företagsbyte</button>
        </form>}
       </section>
      </article>}
     </div>;
    })}
   </div>}
   <div className="superuser-pagination">
    <span>Visar {userTotal===0?0:(userPage-1)*25+1}–{Math.min(userPage*25,userTotal)} av {userTotal} användare</span>
    <div><button type="button" className="secondary-btn" disabled={loading||userPage<=1} onClick={()=>changeUserPage(userPage-1)}>Föregående</button><b>Sida {userPage} av {totalUserPages}</b><button type="button" className="secondary-btn" disabled={loading||userPage>=totalUserPages} onClick={()=>changeUserPage(userPage+1)}>Nästa</button></div>
   </div>
  </section></details>
  {error&&<p className="auth-error">{error}</p>}{notice&&<p className="auth-notice">{notice}</p>}
  <details className="admin-collapsible"><summary><span><MessageSquare size={18}/> Feedback ({feedback.length})</span><small>Synpunkter från alla företag och användare</small></summary><section className="admin-history"><div className="admin-section-title"><b>Senaste feedback</b><button className="icon-button" onClick={loadFeedback} disabled={feedbackLoading} title="Uppdatera"><RefreshCw size={16}/></button></div>{feedbackLoading?<p>Hämtar feedback…</p>:feedback.length?feedback.map(row=>{const author=users.find(user=>user.id===row.user_id);const company=companies.find(item=>item.id===row.company_id);return <article className="release-row" key={row.id}><div className="superuser-user-head"><div><b>{author?.full_name||author?.email||'Användare'}</b><small>{company?.name||'Okänt företag'} · {row.created_at?new Date(row.created_at).toLocaleString('sv-SE',{dateStyle:'short',timeStyle:'short'}):'Datum saknas'}</small></div></div><p className="feedback-message">{row.message}</p></article>}):<p>Ingen feedback har skickats ännu.</p>}{feedbackError&&<p className="auth-error">Kunde inte hämta feedback: {feedbackError}</p>}</section></details>
  <p className="members-note">Endast global superuser kan hantera konton, företagskopplingar och läsa inskickad feedback. Företagsroller kan inte ge eller ta bort superuser-status.</p>
 </section></div>;
}


// Isolera renderingsfel i den globala administrationspanelen så att ett fel
// i en del av panelen inte släcker hela ByggKalk-gränssnittet.
class SuperuserPanel extends React.Component {
  state = { hasError: false, errorMessage: '' };

  static getDerivedStateFromError(error) {
    return { hasError: true, errorMessage: error?.message || 'Okänt renderingsfel.' };
  }

  componentDidCatch(error) {
    console.error('Superuser-panelen kunde inte visas:', error);
  }

  render() {
    if (this.state.hasError) {
      return <div className="modal-backdrop" role="presentation">
        <section className="admin-modal superuser-modal" role="alert">
          <header className="modal-head"><div><span className="eyebrow">GLOBAL SYSTEMADMINISTRATION</span><h2>Superuser kunde inte visas</h2></div>
            <button className="icon-button" onClick={this.props.onClose}>Stäng</button>
          </header>
          <p className="auth-error">Ett fel uppstod när panelen skulle ritas upp.</p>
          <pre className="superuser-error-detail">{this.state.errorMessage}</pre>
          <button className="secondary-btn" onClick={() => this.setState({hasError:false,errorMessage:''})}>Försök igen</button>
        </section>
      </div>;
    }
    return <SuperuserPanelContent {...this.props} />;
  }
}

export default SuperuserPanel;
