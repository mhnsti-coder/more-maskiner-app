import React,{useEffect,useState} from 'react';
import {Camera,FolderOpen,Plus,Trash2,Printer,ArrowLeft,Edit2,Check,X,FileText,Upload,Download} from 'lucide-react';
import {listProjects,getProjectBundle,saveFacade,saveOpening,deleteProject,deleteFacade,deleteOpening,listProjectDocuments,saveProjectDocument,getProjectDocumentUrl,getProjectDocumentDownloadUrl,renameProjectDocument,deleteProjectDocument,listProjectMembers,addProjectMember,removeProjectMember,updateProjectStatus,updatePlannedProjectStartDate,updatePlannedProjectEndDate,listProjectStatusHistory} from './projectStore.js';
import {jsPDF, addByggKalkPdfFooter, getCompanyLogoDataUrl, downloadReportPdf} from './pdfExport.js';
import { supabase } from './supabase.js';
import { isGlobalSuperuserUser } from './superuserDisplay.js';
import './projects.css';
import TimeEstimateReadonlyDetails from './TimeEstimateReadonlyDetails.jsx';
import { projectLabel } from './ProjectCreationFields.jsx';
import { buildProjectWorkTimeSummary } from './projectDiaryWorkMoments.js';
import { buildProjectTimeComparison, formatHoursAndMinutes } from './projectTimeComparison.js';
import { buildCalculationResultCards, buildDimensionCards, removeDuplicateDimensionCards, ResultMetricCards } from './CalculationResultCards.jsx';

const emptyOpening={type:'window',widthDm:'',heightDm:'',notes:''};
const formatWorkHours=value=>new Intl.NumberFormat('sv-SE',{minimumFractionDigits:2,maximumFractionDigits:2}).format(Number(value)||0)+' tim';
const calculationLabel=type=>({material:'Materialåtgång',wall:'Reglar, stomme & panel',roof:'Takberäkning',trall:'Trall',trim:'Smyg & foder',openings:'Fönster & dörrar',fence:'Staket & panel',time_estimate:'Tidsuppskattning'}[type]||type||'Beräkning');
const facadeLabel=name=>{const value=String(name||'Fasad');if(value.includes('BK-LEGACY:')){const close=value.indexOf(']');return (close>=0?value.slice(close+1):value.replace('BK-LEGACY:','')).trim()||'Fasad';}const match=value.match(/(front|back|gable1|gable2)$/i);return match?({front:'Framsida',back:'Baksida',gable1:'Gavel 1',gable2:'Gavel 2'}[match[1].toLowerCase()]||value):value;};
const buildOpeningLabels=(facades,openings)=>{const facadeOrder=new Map(facades.map((facade,index)=>[facade.id,index]));const counters={window:0,door:0};const labels={};[...openings].sort((a,b)=>(facadeOrder.get(a.facadeId)??Number.MAX_SAFE_INTEGER)-(facadeOrder.get(b.facadeId)??Number.MAX_SAFE_INTEGER)||Number(a.number)-Number(b.number)).forEach(opening=>{const type=opening.type==='door'?'door':'window';counters[type]+=1;labels[opening.id]=(type==='door'?'D':'F')+counters[type];});return labels;};
const imageAsJpeg=url=>new Promise((resolve,reject)=>{const image=new Image();image.crossOrigin='anonymous';image.onload=()=>{try{const canvas=document.createElement('canvas');canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;canvas.getContext('2d').drawImage(image,0,0);resolve(canvas.toDataURL('image/jpeg',0.9));}catch(e){reject(e)}};image.onerror=()=>reject(new Error('En fasadbild kunde inte läsas in till PDF.'));image.src=url;});
export default function ProjectsWorkspace({company,session,onEditCalculation,onEditOpenings,onProjectsChanged,initialProjectId}){
 const [projects,setProjects]=useState([]),[projectKilometers,setProjectKilometers]=useState(0),[projectMemberships,setProjectMemberships]=useState([]),[projectStats,setProjectStats]=useState({}),[selectedStatus,setSelectedStatus]=useState(null),[bundle,setBundle]=useState(null),[calculations,setCalculations]=useState([]),[workTimeSummary,setWorkTimeSummary]=useState([]),[workTimeDates,setWorkTimeDates]=useState([]),[workTimeError,setWorkTimeError]=useState(''),[companyMembers,setCompanyMembers]=useState([]),[projectMembers,setProjectMembers]=useState([]),[memberToAdd,setMemberToAdd]=useState(''),[startDateDraft,setStartDateDraft]=useState(''),[startDateFeedback,setStartDateFeedback]=useState(''),[plannedEndDateDraft,setPlannedEndDateDraft]=useState(''),[plannedEndDateFeedback,setPlannedEndDateFeedback]=useState(''),[statusHistory,setStatusHistory]=useState([]),[projectNotes,setProjectNotes]=useState([]),[noteDraft,setNoteDraft]=useState(''),[showCloseDialog,setShowCloseDialog]=useState(false),[closureNote,setClosureNote]=useState(''),[projectOwnerFilter,setProjectOwnerFilter]=useState('mine'),[documents,setDocuments]=useState([]),[previewDocument,setPreviewDocument]=useState(null),[previewUrl,setPreviewUrl]=useState(''),[documentBusy,setDocumentBusy]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[pending,setPending]=useState(null),[opening,setOpening]=useState(emptyOpening),[editingOpeningId,setEditingOpeningId]=useState(null);
 const openingLabels=buildOpeningLabels(bundle?.facades||[],bundle?.openings||[]);
 const nextOpeningLabel=type=>(type==='door'?'D':'F')+(Object.values(openingLabels).filter(label=>label.startsWith(type==='door'?'D':'F')).length+1);
 const refresh=async()=>{
  const rows=await listProjects(company.id);
  setProjects(rows);
  const {data:memberRows,error:memberError}=await supabase.from('project_members').select('project_id,user_id').eq('company_id',company.id);
  if(memberError)throw memberError;
  setProjectMemberships(memberRows||[]);
  if(!rows.length){setProjectStats({});return;}
  const [calcResponse,photoResponse,driveResponse]=await Promise.all([
   supabase.from('build_saved_calculations').select('project_id,calculation_type,created_at').eq('company_id',company.id).in('project_id',rows.map(project=>project.id)),
   supabase.from('project_photos').select('project_id').eq('company_id',company.id).in('project_id',rows.map(project=>project.id)),
   supabase.rpc('get_project_diary_kilometers',{p_company_id:company.id,p_project_id:null})
  ]);
  if(calcResponse.error)throw calcResponse.error;
  if(photoResponse.error)throw photoResponse.error;
  if(driveResponse.error)throw driveResponse.error;
  const stats={};
  for(const calc of calcResponse.data||[]){
   const current=stats[calc.project_id]||{count:0,types:[],latestAt:'',hasOpenings:false};
   current.count+=1;
   if(!current.types.includes(calc.calculation_type))current.types.push(calc.calculation_type);
   if(!current.latestAt||new Date(calc.created_at)>new Date(current.latestAt))current.latestAt=calc.created_at;
   stats[calc.project_id]=current;
  }
  for(const photo of photoResponse.data||[]){const current=stats[photo.project_id]||{count:0,types:[],latestAt:'',hasOpenings:false,kilometers:0};current.hasOpenings=true;stats[photo.project_id]=current;}
  for(const drive of driveResponse.data||[]){const current=stats[drive.project_id]||{count:0,types:[],latestAt:'',hasOpenings:false,kilometers:0};current.kilometers=(current.kilometers||0)+Number(drive.total_kilometers||0);stats[drive.project_id]=current;}
  setProjectStats(stats);
 };
 const memberName=userId=>companyMembers.find(member=>member.user_id===userId)?.full_name||(userId===session.user.id?'Du':'Medarbetare');
 const visibleProjects=projects.filter(project=>projectOwnerFilter==='mine'?projectMemberships.some(member=>member.project_id===project.id&&member.user_id===session.user.id):projectOwnerFilter==='all'?true:projectMemberships.some(member=>member.project_id===project.id&&member.user_id===projectOwnerFilter));
 const renderProjectCard=p=>{const stats=projectStats[p.id]||{count:0,types:[],latestAt:''};const latest=[p.updatedAt,stats.latestAt].filter(Boolean).sort((a,b)=>new Date(b)-new Date(a))[0];const typeNames=stats.types.map(type=>calculationLabel(type));const category=typeNames.length?Array.from(new Set(typeNames)).join(', '):stats.hasOpenings?'Fönster & dörrar':'Projekt';const startDate=p.start_date?new Date(p.start_date+'T00:00:00').toLocaleDateString('sv-SE'):'Ej angivet';const assignedMembers=projectMemberships.filter(member=>member.project_id===p.id&&!isGlobalSuperuserUser(member.user_id));return <button className="project-list-row" key={p.id} onClick={()=>open(p.id)}><span className="project-list-main"><b>{projectLabel(p)}</b><small>Startdatum {startDate}</small><small>{category} · {stats.count} {stats.count===1?'beräkning':'beräkningar'} · Senast ändrat {latest?new Date(latest).toLocaleDateString('sv-SE'):'–'}</small><small>Körsträcka: {new Intl.NumberFormat('sv-SE',{maximumFractionDigits:2}).format(Number(stats.kilometers)||0)} km</small><small>Skapat av {memberName(p.created_by)}</small><span className="project-card-members"><small>Tilldelade:</small>{assignedMembers.length?assignedMembers.map(member=><span className="project-card-member" key={member.user_id}><span className="project-card-member-avatar">{memberName(member.user_id)==='Du'?'Du':memberName(member.user_id).trim().charAt(0).toUpperCase()}</span>{memberName(member.user_id)}</span>):<small>Inga medarbetare tilldelade</small>}</span></span><span>{p.customer||'Öppna'} →</span></button>};
 const plannedProjects=visibleProjects.filter(project=>project.status==='planned');
 const activeProjects=visibleProjects.filter(project=>project.status==='active');
 const completedProjects=visibleProjects.filter(project=>['completed','archived'].includes(project.status));
 useEffect(()=>{
  refresh().catch(e=>setError(e.message));
  let active=true;
  const loadCompanyMembers=async()=>{
   const {data,error}=await supabase.functions.invoke('company-list-members',{body:{companyId:company.id}});
   if(!active)return;
   if(!error&&!data?.error){
    setCompanyMembers((data?.members||[]).filter(member=>!isGlobalSuperuserUser(member.user_id)&&member.user_id!==session.user.id).map(member=>({
     user_id:member.user_id,
     full_name:member.display_name?.trim()||member.full_name?.trim()||member.email?.trim()||'Användare'
    })));
    return;
   }
   const {data:rows,error:rowsError}=await supabase.from('company_members').select('user_id,full_name').eq('company_id',company.id);
   if(active&&!rowsError)setCompanyMembers((rows||[]).filter(member=>!isGlobalSuperuserUser(member.user_id)&&member.user_id!==session.user.id));
  };
  loadCompanyMembers();
  return ()=>{active=false;};
 },[company.id]);
 const open=async id=>{setBusy(true);setError('');setWorkTimeSummary([]);setWorkTimeError('');setProjectKilometers(0);try{
  const [nextBundle,calcResponse,nextDocuments,workTimeResponse,workTimeDateResponse,notesResponse,driveResponse]=await Promise.all([
    getProjectBundle(id,company.id),
    supabase.from('build_saved_calculations').select('id,title,calculation_type,input_values,result_values,created_at,user_id,project_id').eq('project_id',id).eq('company_id',company.id).order('created_at',{ascending:false}),
    listProjectDocuments(id,company.id),
    supabase.rpc('get_project_diary_summary',{p_project_id:id,p_company_id:company.id}),
    supabase.rpc('get_project_diary_date_summary',{p_project_id:id,p_company_id:company.id}),
    supabase.from('project_notes').select('id,author_id,body,created_at,updated_at').eq('project_id',id).eq('company_id',company.id).order('created_at',{ascending:false}),
    supabase.rpc('get_project_diary_kilometers',{p_company_id:company.id,p_project_id:id})
  ]);
  if(calcResponse.error)throw calcResponse.error;
  setBundle(nextBundle);setCalculations(calcResponse.data||[]);setProjectNotes(notesResponse.data||[]);setNoteDraft('');setDocuments(await Promise.all(nextDocuments.map(async document=>{const imageFile=(document.mime_type||'').startsWith('image/')||/\\.(jpe?g|png|webp|heic|heif)$/i.test(document.file_name||'');return imageFile?{...document,preview_url:await getProjectDocumentUrl(document)}:document;})));setPreviewDocument(null);setPreviewUrl('');setWorkTimeSummary(workTimeResponse.data||[]);setWorkTimeDates(workTimeDateResponse.data||[]);setProjectKilometers((driveResponse.data||[]).reduce((sum,row)=>sum+Number(row.total_kilometers||0),0));setWorkTimeError(workTimeResponse.error?.message||workTimeDateResponse.error?.message||'');setProjectMembers(await listProjectMembers(id,company.id));setStatusHistory(await listProjectStatusHistory(id,company.id));setStartDateDraft(nextBundle.project.start_date||'');setStartDateFeedback('');setPlannedEndDateDraft(nextBundle.project.planned_end_date||'');setPlannedEndDateFeedback('');setShowCloseDialog(false);setClosureNote('');setPending(null);setEditingOpeningId(null);
 }catch(e){setError('Projektet kunde inte öppnas: '+e.message)}finally{setBusy(false)}};
 useEffect(()=>{if(initialProjectId)open(initialProjectId);},[initialProjectId]);
 const upload=async e=>{const files=Array.from(e.target.files||[]);if(!files.length||!bundle)return;setBusy(true);setError('');try{const maxBytes=20*1024*1024;const tooLarge=files.find(file=>file.size>maxBytes);if(tooLarge)throw new Error('"'+tooLarge.name+'" är större än 20 MB. Välj mindre bilder.');for(let index=0;index<files.length;index+=1){const file=files[index];const baseName=file.name.replace(/\.[^.]+$/,'')||'Fasad';const name=files.length===1?baseName:baseName+' '+(index+1);await saveFacade({projectId:bundle.project.id,companyId:company.id,userId:session.user.id,name,imageBlob:file,mimeType:file.type});}await open(bundle.project.id);}catch(e){setError(e.message)}finally{setBusy(false);e.target.value=''}};
 const uploadDocuments=async e=>{const files=Array.from(e.target.files||[]);if(!files.length||!bundle)return;setDocumentBusy(true);setError('');try{for(const file of files)await saveProjectDocument({projectId:bundle.project.id,companyId:company.id,userId:session.user.id,file});setDocuments(await listProjectDocuments(bundle.project.id,company.id));}catch(e){setError(e.message)}finally{setDocumentBusy(false);e.target.value=''}};
 const isImageDocument=document=>(document.mime_type||'').startsWith('image/')||/\\.(jpe?g|png|webp|heic|heif)$/i.test(document.file_name||'');
 const openDocument=async(document)=>{const popup=isImageDocument(document)?null:window.open('about:blank','_blank');setDocumentBusy(true);setError('');try{const url=document.preview_url||await getProjectDocumentUrl(document);if(isImageDocument(document)){setPreviewDocument(document);setPreviewUrl(url);}else if(popup){popup.location.href=url;}else{window.location.href=url;}}catch(e){if(popup)popup.close();setError(e.message)}finally{setDocumentBusy(false)}};
 const renameDocument=async document=>{const nextName=window.prompt('Nytt filnamn',document.file_name);if(nextName===null||nextName.trim()===document.file_name)return;setDocumentBusy(true);setError('');try{await renameProjectDocument(document,company.id,nextName);setDocuments(current=>current.map(item=>item.id===document.id?{...item,file_name:nextName.trim()}:item));}catch(e){setError(e.message)}finally{setDocumentBusy(false)}};
 const removeDocument=async document=>{if(!window.confirm('Ta bort filen "'+document.file_name+'"?'))return;setDocumentBusy(true);setError('');try{await deleteProjectDocument(document,company.id);setDocuments(await listProjectDocuments(bundle.project.id,company.id));}catch(e){setError(e.message)}finally{setDocumentBusy(false)}};
 const documentSize=bytes=>bytes<1024*1024?Math.max(1,Math.round(bytes/1024))+' kB':(bytes/1024/1024).toLocaleString('sv-SE',{maximumFractionDigits:1})+' MB';
 const place=(e,facade)=>{if(busy)return;const r=e.currentTarget.getBoundingClientRect(),rows=bundle.openings.filter(x=>x.facadeId===facade.id);setEditingOpeningId(null);setOpening(emptyOpening);setPending({facadeId:facade.id,facadeName:facadeLabel(facade.name),x:(e.clientX-r.left)/r.width*100,y:(e.clientY-r.top)/r.height*100,number:Math.max(0,...rows.map(x=>x.number))+1})};
 const editOpening=o=>{const facade=bundle.facades.find(item=>item.id===o.facadeId);setPending({facadeId:o.facadeId,facadeName:facade?facadeLabel(facade.name):'Fasad',x:o.x,y:o.y,number:o.number});setOpening({type:o.type,widthDm:String(Number(o.widthMm)/100),heightDm:String(Number(o.heightMm)/100),notes:o.notes||''});setEditingOpeningId(o.id)};
 const cancelOpening=()=>{setPending(null);setEditingOpeningId(null);setOpening(emptyOpening)};
 const addOpening=async e=>{e.preventDefault();setBusy(true);setError('');try{await saveOpening({...pending,type:opening.type,widthMm:Math.round(Number(String(opening.widthDm).replace(',','.'))*100),heightMm:Math.round(Number(String(opening.heightDm).replace(',','.'))*100),notes:opening.notes,id:editingOpeningId||undefined,projectId:bundle.project.id,companyId:company.id,userId:session.user.id});cancelOpening();await open(bundle.project.id)}catch(e){setError(e.message)}finally{setBusy(false)}};
 const removeCalculation=async item=>{if(!window.confirm('Vill du verkligen ta bort beräkningen “'+(item.title||calculationLabel(item.calculation_type))+'”? Den kan inte återskapas.'))return;setBusy(true);setError('');try{const {error:deleteError}=await supabase.from('build_saved_calculations').delete().eq('id',item.id).eq('company_id',company.id).eq('project_id',bundle.project.id);if(deleteError)throw deleteError;setCalculations(current=>current.filter(row=>row.id!==item.id));}catch(e){setError('Beräkningen kunde inte tas bort: '+e.message);}finally{setBusy(false)}};
 const removeProject=async()=>{if(!window.confirm('Är du säker på att du vill ta bort projektet? Projektet och dess tillhörande innehåll kommer att tas bort permanent.'))return;setBusy(true);try{await deleteProject(bundle.project.id,company.id);setBundle(null);await refresh()}catch(e){setError(e.message)}finally{setBusy(false)}};
 const canManage=company.role==='admin'||bundle?.project.created_by===session.user.id;
 const isProjectMember=projectMembers.some(member=>member.user_id===session.user.id);
 const canEditOpening=o=>canManage||o.created_by===session.user.id;
 const saveStartDate=async e=>{e.preventDefault();if(!bundle)return;setBusy(true);setError('');setStartDateFeedback('');try{const updated=await updatePlannedProjectStartDate({projectId:bundle.project.id,companyId:company.id,startDate:startDateDraft});setBundle(current=>current?{...current,project:{...current.project,start_date:updated.start_date,status:updated.status}}:current);setStartDateDraft(updated.start_date);await refresh();await onProjectsChanged?.();setStartDateFeedback('Startdatumet har uppdaterats och sparats.');}catch(e){setStartDateFeedback('Startdatumet kunde inte sparas: '+e.message);}finally{setBusy(false)}};
 const savePlannedEndDate=async e=>{e.preventDefault();if(!bundle)return;setBusy(true);setError('');setPlannedEndDateFeedback('');try{
  const updated=await updatePlannedProjectEndDate({projectId:bundle.project.id,companyId:company.id,startDate:bundle.project.start_date,plannedEndDate:plannedEndDateDraft});
  setBundle(current=>current?{...current,project:{...current.project,planned_end_date:updated.planned_end_date}}:current);
  setPlannedEndDateDraft(updated.planned_end_date||'');await refresh();await onProjectsChanged?.();
  setPlannedEndDateFeedback('Planerat slutdatum har uppdaterats och sparats.');
 }catch(e){setPlannedEndDateFeedback('Planerat slutdatum kunde inte sparas: '+e.message);}finally{setBusy(false)}};
 const changeProjectStatus=async status=>{if(!bundle||!isProjectMember)return;const closing=status==='completed';if(!closing&&!window.confirm('Återöppna projektet?'))return;setBusy(true);setError('');try{await updateProjectStatus({projectId:bundle.project.id,companyId:company.id,status,note:closing?closureNote.trim():''});if(closing){const {data:admins,error:adminError}=await supabase.from('company_members').select('user_id').eq('company_id',company.id).in('role',['admin','owner']);if(adminError)throw adminError;const recipients=(admins||[]).map(row=>row.user_id);if(recipients.length){const message=projectLabel(bundle.project)+' har markerats som avslutat.'+(closureNote.trim()?'\\n\\nAvslutsnotering: '+closureNote.trim():'');const {data:post,error:postError}=await supabase.from('interninfo_posts').insert({company_id:company.id,author_id:session.user.id,title:'Projekt avslutat',body:message,recipient_scope:'selected',recipient_user_ids:recipients}).select('id').single();if(postError)throw postError;if(import.meta.env.VITE_VAPID_PUBLIC_KEY)await supabase.functions.invoke('interninfo-push',{body:{companyId:company.id,postId:post.id}});}}setShowCloseDialog(false);setClosureNote('');await open(bundle.project.id);await refresh();await onProjectsChanged?.();}catch(e){setError(e.message)}finally{setBusy(false)}};
 const addMember=async()=>{if(!memberToAdd||!bundle)return;setBusy(true);setError('');try{await addProjectMember({projectId:bundle.project.id,companyId:company.id,userId:memberToAdd,addedBy:session.user.id});setProjectMembers(await listProjectMembers(bundle.project.id,company.id));setMemberToAdd('');}catch(e){setError(e.message)}finally{setBusy(false)}};
 const removeMember=async userId=>{if(!bundle)return;setBusy(true);setError('');try{await removeProjectMember({projectId:bundle.project.id,companyId:company.id,userId});setProjectMembers(await listProjectMembers(bundle.project.id,company.id));}catch(e){setError(e.message)}finally{setBusy(false)}};
 const createProjectPdf=async()=>{
  if(!bundle)return;setBusy(true);setError('');
  try{
   const project=bundle.project;
   const displayNumber=value=>value===null||value===undefined||value===''?'–':new Intl.NumberFormat('sv-SE',{maximumFractionDigits:2}).format(Number(value));
   const statusLabel=({planned:'Planerat',active:'Aktivt',completed:'Avslutat',archived:'Avslutat'})[project.status]||project.status||'–';
   const purchaseRows=[];
   const addRow=(label,quantity,detail='')=>{
    if(quantity===null||quantity===undefined||quantity===''||Number(quantity)===0)return;
    const qty=typeof quantity==='number'?new Intl.NumberFormat('sv-SE',{maximumFractionDigits:2}).format(quantity):String(quantity);
    purchaseRows.push([label,qty+' · '+(detail||'Dimension: kompletteras hos bygghandeln')]);
   };
   calculations.filter(item=>item.calculation_type!=='time_estimate').forEach(item=>{
    const input=item.input_values||{},result=item.result_values||{};
    const title=item.title||calculationLabel(item.calculation_type);
    if(item.calculation_type==='trall'){
     const dimension=result.dimension||input.dimension||'';
     const stockCounts=Array.isArray(result.recommendedStockCounts)?result.recommendedStockCounts:[];
     if(stockCounts.length){
      stockCounts.forEach(stock=>addRow('Trallbräda – '+title,stock.purchaseCount??stock.count,(dimension?dimension+' · ':'')+displayNumber(stock.boardLengthM)+' m inköpslängd'));
     }else{
      addRow('Trallbräda – '+title,result.totalPurchaseCount,dimension?'Dimension '+dimension+' · '+displayNumber(result.recommendedBoardLengthM||result.selectedStockLengthM)+' m inköpslängd':'Dimension: kompletteras hos bygghandeln');
     }
     addRow('Bjälkar – '+title,result.joists,'Dimension: kompletteras hos bygghandeln');
     addRow('Trallskruv – '+title,result.recommendedScrews??result.excelScrews,result.screwDimension?'Dimension '+result.screwDimension:'Dimension: kompletteras hos bygghandeln');
    }else if(item.calculation_type==='fence'){
     const boards=result.boards||{};
     const dimension=result.boardWidthMm||input.boardWidthMm;
     const length=boards.pieceLengthM||result.heightM||input.heightM;
     const purchaseLength=boards.stockLengthM||input.stockLengthM;
     addRow('Staketbräda – '+title,boards.recommendedStockLengths||result.recommendedStockLengths,(dimension?dimension+' mm × ':'')+displayNumber(length)+' m kaplängd · '+displayNumber(purchaseLength)+' m inköpslängd');
    }else if(item.calculation_type==='wall'){
     const stockLength=result.stockLengthM||input.stock;
     const surfaces=Array.isArray(input.surfaces)?input.surfaces:[];
     const selections=surfaces.map(s=>s.selection).filter(Boolean);
     const selection=selections.length?Array.from(new Set(selections)).join(', '):'';
     const detail=(selection?'c/c '+selection+' mm · ':'')+'Dimension: kompletteras hos bygghandeln · '+displayNumber(stockLength)+' m inköpslängd';
     addRow('Reglar – '+title,result.recommendedPurchaseCount,detail);
     addRow('Stående reglar – '+title,result.totalStandingStuds,'Dimension: kompletteras hos bygghandeln');
     const structure=result.structureLpm||{};
     (structure.rows||[]).filter(row=>Number(row.purchaseCount)>0).forEach(row=>addRow(row.label+' – '+title,row.purchaseCount,'Dimension: kompletteras hos bygghandeln · '+displayNumber(structure.stockLengthM||stockLength)+' m inköpslängd'));
    }
   });
   const sections=[];
   calculations.filter(item=>item.calculation_type!=='time_estimate').forEach(item=>{
    const input=item.input_values||{},result=item.result_values||{};
    const title=item.title||calculationLabel(item.calculation_type);
    const resultCards=buildCalculationResultCards(item);
    const dimensionCards=removeDuplicateDimensionCards(
     buildDimensionCards(input,result,item.calculation_type),
     resultCards
    ).map(([label,value])=>({label,value}));
    const rows=[...resultCards,...dimensionCards].map(card=>[card.label,card.value]);
    sections.push({title:title+' – Resultat',rows:rows.length?rows:[['Information','Inga resultatvärden finns sparade.']]});
   });
   if(!purchaseRows.length)sections.push({title:'Inköpslista',rows:[['Information','Inga materialberäkningar med inköpsmängder finns sparade i projektet.']]});
   await downloadReportPdf({
    companyId:company.id,
    companyName:company.name,
    companyLogoPath:company.logo_path||'',
    title:'',
    subtitle:'Färdiga inköpsmängder och beräkningsresultat. Inga inmatningsvärden eller beräkningssteg visas.',
    marking:project.project_number||'',
    projectName:project.name||'',
    purchaseRows,
    sections,
    filename:'byggkalk-inkopslista-'+String(project.name||'underlag').replace(/[^a-z0-9åäö_-]+/gi,'_')
   });
  }catch(e){setError('PDF kunde inte skapas: '+(e.message||'Försök igen.'));}
  finally{setBusy(false);}
 };
 const saveProjectNote=async e=>{e.preventDefault();if(!bundle||!noteDraft.trim())return;setDocumentBusy(true);setError('');try{const {data,error:noteError}=await supabase.from('project_notes').insert({company_id:company.id,project_id:bundle.project.id,author_id:session.user.id,body:noteDraft.trim()}).select('id,author_id,body,created_at,updated_at').single();if(noteError)throw noteError;setProjectNotes(current=>[data,...current]);setNoteDraft('');}catch(e){setError('Anteckningen kunde inte sparas: '+e.message)}finally{setDocumentBusy(false)}};
 const deleteProjectNote=async note=>{if(!window.confirm('Ta bort anteckningen?'))return;setDocumentBusy(true);setError('');try{const {error:noteError}=await supabase.from('project_notes').delete().eq('id',note.id).eq('company_id',company.id);if(noteError)throw noteError;setProjectNotes(current=>current.filter(item=>item.id!==note.id));}catch(e){setError('Anteckningen kunde inte tas bort: '+e.message)}finally{setDocumentBusy(false)}};
 const createWorkTimePdf=async()=>{
  if(!bundle)return;setBusy(true);setError('');
  try{
   const summary=buildProjectWorkTimeSummary(workTimeSummary);
   const {data:driveRows,error:driveError}=await supabase.rpc('get_project_diary_kilometers',{p_company_id:company.id,p_project_id:bundle.project.id});
   if(driveError)throw driveError;
   const driveTotal=(driveRows||[]).reduce((sum,row)=>sum+Number(row.total_kilometers||0),0);
   const driveDetailRows=(driveRows||[]).map(row=>[new Date(row.work_date+'T00:00:00').toLocaleDateString('sv-SE'),new Intl.NumberFormat('sv-SE',{maximumFractionDigits:2}).format(Number(row.total_kilometers)||0)+' km']);
   const personRows=summary.people.flatMap(person=>[
    ...person.moments.map(moment=>[person.name+' – '+moment.name,formatWorkHours(moment.hours)]),
    ['Summa '+person.name,formatWorkHours(person.totalHours)]
   ]);
   const momentRows=summary.moments.map(moment=>[moment.name,formatWorkHours(moment.hours)]);
   await downloadReportPdf({
    companyId:company.id,companyName:company.name,companyLogoPath:company.logo_path||'',
    title:'Arbetstid – '+projectLabel(bundle.project),
    subtitle:'Sammanställning av registrerad arbetstid för samtliga personer i det valda projektet.',
    sections:[
     {title:'Arbetstid per snickare och arbetsmoment',rows:personRows.length?personRows:[['Information','Ingen arbetstid är registrerad i projektet.']]},
     {title:'Total arbetstid per arbetsmoment',rows:momentRows.length?momentRows:[['Information','Inga arbetsmoment har registrerad tid.']]},
     {title:'Total arbetstid i projektet',rows:[['Totalt',formatWorkHours(summary.totalHours)]]},
      {title:'Körsträcka i projektet',rows:[...driveDetailRows,['Summa körsträcka',new Intl.NumberFormat('sv-SE',{maximumFractionDigits:2}).format(driveTotal)+' km']]},
      {title:'Projektanteckningar',rows:projectNotes.length?projectNotes.slice().reverse().map(note=>[new Date(note.created_at).toLocaleString('sv-SE')+' · '+memberName(note.author_id),note.body]):[['Information','Inga projektanteckningar finns.']]}
    ],
    filename:'byggkalk-arbetstid-'+String(bundle.project.name||'projekt').replace(/[^a-z0-9åäö_-]+/gi,'_')
   });
  }catch(e){setError('PDF kunde inte skapas: '+(e.message||'Försök igen.'));}
  finally{setBusy(false);}
 };
 const createFacadePdf=async()=>{
  if(!bundle)return;setBusy(true);setError('');
  try{
   const displayNumber=value=>value===null||value===undefined||value===''?'–':new Intl.NumberFormat('sv-SE',{maximumFractionDigits:2}).format(Number(value));
   const companyLogoDataUrl=await getCompanyLogoDataUrl(company.id,company.logo_path);
   const pdf=new jsPDF({orientation:'portrait',unit:'mm',format:'a4'});
   const left=15,right=195;
   const header=()=>{pdf.setFont('helvetica','bold');pdf.setFontSize(8);pdf.setTextColor(170,35,43);pdf.text('BYGGKALK',left,10);pdf.setFont('helvetica','normal');pdf.setTextColor(75,75,75);pdf.text(String(company.name||''),companyLogoDataUrl?right-29:right,10,{align:'right'});if(companyLogoDataUrl){try{pdf.addImage(companyLogoDataUrl,undefined,right-25,2,25,11,undefined,'FAST');}catch{}}pdf.setDrawColor(210,210,210);pdf.line(left,13,right,13);};
   const projectTitle=()=>{pdf.setFont('helvetica','bold');pdf.setFontSize(16);pdf.setTextColor(25,25,25);pdf.text('Projektunderlag',left,23);pdf.setFontSize(11);pdf.text('Märkning:',left,31);pdf.setFont('helvetica','normal');pdf.text(projectLabel(bundle.project),left+25,31);};
   header();projectTitle();
   pdf.setFont('helvetica','normal');pdf.setFontSize(8);pdf.setTextColor(65,65,65);
   const projectLines=[bundle.project.customer,bundle.project.address,bundle.project.notes].filter(Boolean);
   let infoY=37;
   for(const line of projectLines){const lines=pdf.splitTextToSize(String(line),right-left);pdf.text(lines,left,infoY);infoY+=lines.length*3.5+1;}
   const facades=bundle.facades||[];
   const prepared=[];
   for(const facade of facades){
    let imageData=null,image=null;
    if(facade.imageUrl){
     imageData=await imageAsJpeg(facade.imageUrl);
     image=new Image();image.src=imageData;
     await new Promise((ok,no)=>{image.onload=ok;image.onerror=no;});
    }
    prepared.push({facade,imageData,image});
   }
   for(let index=0;index<prepared.length;index+=4){
    if(index>0)pdf.addPage();
    header();
    pdf.setFont('helvetica','bold');pdf.setFontSize(12);pdf.setTextColor(25,25,25);
    pdf.text('Fasadbilder',left,23);
    const pageItems=prepared.slice(index,index+4);
    const cellW=86,cellH=112,gapX=8,gapY=8,startY=31;
    for(let k=0;k<pageItems.length;k++){
     const {facade,imageData,image}=pageItems[k];
     const col=k%2,row=Math.floor(k/2);
     const cellX=left+col*(cellW+gapX),cellY=startY+row*(cellH+gapY);
     pdf.setFont('helvetica','bold');pdf.setFontSize(10);pdf.setTextColor(30,30,30);
     pdf.text(facadeLabel(facade.name),cellX,cellY+5);
     if(imageData&&image){
      const maxW=cellW-2,maxH=cellH-14;
      const scale=Math.min(maxW/image.naturalWidth,maxH/image.naturalHeight);
      const w=image.naturalWidth*scale,h=image.naturalHeight*scale;
      const x=cellX+(cellW-w)/2,top=cellY+9+(maxH-h)/2;
      pdf.addImage(imageData,'JPEG',x,top,w,h,undefined,'FAST');
      bundle.openings.filter(o=>o.facadeId===facade.id).forEach(o=>{
       const px=x+w*Number(o.x)/100,py=top+h*Number(o.y)/100;
       pdf.setFillColor(217,39,48);pdf.setDrawColor(255,255,255);pdf.circle(px,py,3.2,'FD');
       pdf.setFont('helvetica','bold');pdf.setFontSize(6);pdf.setTextColor(255,255,255);
       pdf.text(String(openingLabels[o.id]||o.number),px,py+0.9,{align:'center'});
      });
     }else{
      pdf.setFont('helvetica','italic');pdf.setFontSize(8);pdf.setTextColor(170,70,70);
      pdf.text('Fasadbild saknas',cellX,cellY+22);
     }
    }
   }
   pdf.addPage();header();
   pdf.setFont('helvetica','bold');pdf.setFontSize(13);pdf.setTextColor(25,25,25);
   pdf.text('Sammanställning för beställning',left,23);
   const openings=bundle.openings||[];
   const tableTop=34,availableH=238,headerH=8;
   const rowH=openings.length?Math.min(7,Math.max(4.5,(availableH-headerH)/openings.length)):7;
   const fontSize=Math.min(8,Math.max(5.5,rowH*1.12));
   const cols={nr:left,facade:left+13,type:left+55,width:left+83,height:left+108,notes:left+135};
   pdf.setFont('helvetica','bold');pdf.setFontSize(8);pdf.setTextColor(35,35,35);
   pdf.text('Nr',cols.nr,tableTop);pdf.text('Fasad',cols.facade,tableTop);pdf.text('Typ',cols.type,tableTop);pdf.text('Bredd',cols.width,tableTop);pdf.text('Höjd',cols.height,tableTop);pdf.text('Anteckning',cols.notes,tableTop);
   pdf.setDrawColor(190,190,190);pdf.line(left,tableTop+2,right,tableTop+2);
   let rowY=tableTop+headerH;
   for(const o of openings){
    pdf.setFont('helvetica','normal');pdf.setFontSize(fontSize);pdf.setTextColor(35,35,35);
    pdf.text(String(openingLabels[o.id]||o.number),cols.nr,rowY);
    pdf.text(facadeLabel(facades.find(f=>f.id===o.facadeId)?.name).slice(0,20),cols.facade,rowY);
    pdf.text(o.type==='door'?'Dörr':'Fönster',cols.type,rowY);
    pdf.text(displayNumber(Number(o.widthMm)/100),cols.width,rowY);
    pdf.text(displayNumber(Number(o.heightMm)/100),cols.height,rowY);
    pdf.text(String(o.notes||'–').slice(0,Math.max(12,Math.floor(34*fontSize/8))),cols.notes,rowY);
    rowY+=rowH;
   }
   for(let page=1;page<=pdf.getNumberOfPages();page++){pdf.setPage(page);addByggKalkPdfFooter(pdf);}
   pdf.save('byggkalk-projekt-'+String(bundle.project.name||'underlag').replace(/[^a-z0-9åäö_-]+/gi,'_')+'.pdf');
  }catch(e){setError('PDF kunde inte skapas: '+(e.message||'Kontrollera projektets bilder och försök igen.'));}
  finally{setBusy(false);}
 };
 return <div className="projects-workspace">
 {!bundle?(initialProjectId&&busy?<div className="project-opening-state" role="status" aria-live="polite">Öppnar projekt…</div>:<><h2>Våra Projekt</h2><p>Samla projektuppgifter, fasadbilder, fönster och dörrar på ett ställe.</p>
 <h3><FolderOpen size={18}/> Projektlista ({visibleProjects.length})</h3><label className="project-owner-filter">Visa projekt<select value={projectOwnerFilter} onChange={e=>setProjectOwnerFilter(e.target.value)}><option value="mine">Mina projekt</option><option value="all">Hela företaget</option>{companyMembers.filter(member=>member.user_id!==session.user.id).map(member=><option key={member.user_id} value={member.user_id}>{member.full_name||'Medarbetare'}</option>)}</select></label>
 <div className="project-status-grid" aria-label="Projektstatus">
  <button type="button" className={`project-status-box planned${selectedStatus==='planned'?' selected':''}`} aria-pressed={selectedStatus==='planned'} onClick={()=>setSelectedStatus(current=>current==='planned'?null:'planned')}><span>Planerade</span><strong>{plannedProjects.length}</strong></button>
  <button type="button" className={`project-status-box active${selectedStatus==='active'?' selected':''}`} aria-pressed={selectedStatus==='active'} onClick={()=>setSelectedStatus(current=>current==='active'?null:'active')}><span>Aktiva</span><strong>{activeProjects.length}</strong></button>
  <button type="button" className={`project-status-box completed${selectedStatus==='completed'?' selected':''}`} aria-pressed={selectedStatus==='completed'} onClick={()=>setSelectedStatus(current=>current==='completed'?null:'completed')}><span>Avslutade</span><strong>{completedProjects.length}</strong></button>
 </div>
 {selectedStatus&&<section className="project-status-results">
  <h3>{selectedStatus==='planned'?'Planerade':selectedStatus==='active'?'Aktiva':'Avslutade'} projekt</h3>
  {selectedStatus==='planned'?(plannedProjects.length?plannedProjects.map(renderProjectCard):<p>Inga planerade projekt.</p>):selectedStatus==='active'?(activeProjects.length?activeProjects.map(renderProjectCard):<p>Inga aktiva projekt.</p>):(completedProjects.length?completedProjects.map(renderProjectCard):<p>Inga avslutade projekt.</p>)}
 </section>}</>) :<>
 <button className="secondary-btn" onClick={()=>setBundle(null)}><ArrowLeft size={16}/> Alla projekt</button>
 <div className="section-title"><h2>{projectLabel(bundle.project)}</h2>{canManage&&<button className="icon-button" disabled={busy} onClick={removeProject}><Trash2/></button>}</div>
 <section className="project-detail-meta" aria-label="Projektinformation">
  <div><span>Startdatum</span><strong>{bundle.project.start_date?new Date(bundle.project.start_date+'T00:00:00').toLocaleDateString('sv-SE'):'Ej angivet'}</strong></div>
  {bundle.project.customer&&<div><span>Kund</span><strong>{bundle.project.customer}</strong></div>}
  {bundle.project.address&&<div><span>Adress</span><strong>{bundle.project.address}</strong></div>}
 </section>
 <div className="project-pdf-action"><button type="button" className="primary-btn" onClick={createProjectPdf} disabled={busy}><Printer size={16}/> Inköpslista PDF</button><button type="button" className="secondary-btn" onClick={createWorkTimePdf} disabled={busy||Boolean(workTimeError)}><Printer size={16}/> Visa arbetstid PDF</button></div>
 
 <section className="project-summary">
  <b>Projektstatus: {bundle.project.status==='planned'?'Planerat':bundle.project.status==='active'?'Aktivt':'Avslutat'}</b>
  {bundle.project.status==='planned'&&<form className="project-start-date-form" onSubmit={saveStartDate}><label>Startdatum<input type="date" value={startDateDraft} onChange={e=>{setStartDateDraft(e.target.value);setStartDateFeedback('')}} required/></label><button type="submit" className="primary-btn" disabled={busy||!startDateDraft||startDateDraft===(bundle.project.start_date||'')}>{busy?'Sparar…':startDateFeedback.startsWith('Startdatumet har uppdaterats')?'Startdatum sparat':'Spara startdatum'}</button></form>}
  {startDateFeedback&&<p className={startDateFeedback.startsWith('Startdatumet har uppdaterats')?'project-start-date-success':'project-start-date-error'} role="status">{startDateFeedback}</p>}
  <form className="project-start-date-form" onSubmit={savePlannedEndDate}><label>Planerat slutdatum<input type="date" min={bundle.project.start_date||undefined} value={plannedEndDateDraft} onChange={e=>{setPlannedEndDateDraft(e.target.value);setPlannedEndDateFeedback('')}}/></label>{Boolean(plannedEndDateDraft||bundle.project.planned_end_date)&&<button type="button" className="secondary-btn project-clear-end-date" disabled={busy} onClick={()=>{setPlannedEndDateDraft('');setPlannedEndDateFeedback('')}}>Ta bort slutdatum</button>}<button type="submit" className="primary-btn" disabled={busy||plannedEndDateDraft===(bundle.project.planned_end_date||'')}>{busy?'Sparar…':plannedEndDateFeedback.startsWith('Planerat slutdatum har uppdaterats')?'Slutdatum sparat':'Spara slutdatum'}</button></form>
  <p className="project-detail-date-hint">Alla medarbetare som kan skapa projekt kan också lägga till, ändra eller ta bort planerat slutdatum. Projektöverblicken uppdateras när du sparar.</p>
  {plannedEndDateFeedback&&<p className={plannedEndDateFeedback.startsWith('Planerat slutdatum har uppdaterats')?'project-start-date-success':'project-start-date-error'} role="status">{plannedEndDateFeedback}</p>}
  {isProjectMember&&bundle.project.status==='active'&&<button type="button" className="primary-btn project-status-action" disabled={busy} onClick={()=>{setClosureNote('');setShowCloseDialog(true)}}>Markera som avslutat</button>}
  {isProjectMember&&['completed','archived'].includes(bundle.project.status)&&<button type="button" className="secondary-btn project-status-action" disabled={busy} onClick={()=>changeProjectStatus('active')}>Återöppna projekt</button>}
 </section>
 {calculations.some(item=>item.calculation_type==='time_estimate')&&<section className="project-summary project-time-comparison" aria-label="Jämförelse av uppskattad och registrerad tid">
  <h3>Tidsuppföljning</h3>
  {workTimeError?<p>Jämförelsen kan inte visas eftersom registrerad arbetstid inte kunde hämtas.</p>:(()=>{const comparison=buildProjectTimeComparison(calculations,workTimeSummary);return <><div className="project-worktime-totals">
   <div><span>Total tidsuppskattning</span><b>{formatHoursAndMinutes(comparison.estimatedHours)}</b></div>
   <div><span>Registrerad arbetstid</span><b>{formatHoursAndMinutes(comparison.actualHours)}</b></div>
   <div className={`project-worktime-grand-total project-time-difference ${comparison.differenceFromEstimateHours!==null&&comparison.differenceFromEstimateHours<0?'faster':'slower'}`}><strong>Skillnad mot tidsuppskattning</strong><strong>{comparison.differenceFromEstimateHours===null?'–':(comparison.differenceFromEstimateHours>0?'+':comparison.differenceFromEstimateHours<0?'−':'')+formatHoursAndMinutes(comparison.differenceFromEstimateHours)}</strong></div>
  </div><p>Positiv skillnad betyder att mer tid har registrerats än den sammanlagda tidsuppskattningen.</p></>})()}
 </section>}
 <details className="project-summary project-worktime-summary"><summary className="project-worktime-toggle"><h3>Arbetstid i projektet</h3><strong>{formatWorkHours(buildProjectWorkTimeSummary(workTimeSummary).totalHours)}</strong></summary>{workTimeError?<p>Arbetstidssammanställningen kunde inte hämtas. Kontrollera att databasmigreringen för arbetstid är installerad.</p>:workTimeSummary.length?<><div className="project-worktime-people">{buildProjectWorkTimeSummary(workTimeSummary).people.map(person=><div className="project-worktime-person" key={person.userId}><div className="project-worktime-person-total"><b>{person.name}</b><strong>{formatWorkHours(person.totalHours)}</strong></div>{person.moments.map(moment=><div className="project-worktime-moment-group" key={moment.id}><div className="project-worktime-moment"><span>{moment.name}</span><b>{formatWorkHours(moment.hours)}</b></div>{workTimeDates.filter(row=>row.user_id===person.userId&&String(row.work_moment_id||'legacy:'+(row.work_moment_name||''))===moment.id).map((row,index)=><div className="project-worktime-date" key={String(row.work_date)+'-'+index}><span>{new Date(row.work_date+'T00:00:00').toLocaleDateString('sv-SE')}</span><span>{formatWorkHours(row.total_hours)}</span></div>)}</div>)}</div>)}</div><div className="project-worktime-totals"><b>Total per arbetsmoment</b>{buildProjectWorkTimeSummary(workTimeSummary).moments.map(moment=><div key={moment.id}><span>{moment.name}</span><b>{formatWorkHours(moment.hours)}</b></div>)}<div className="project-worktime-grand-total"><strong>Total arbetstid i projektet</strong><strong>{formatWorkHours(buildProjectWorkTimeSummary(workTimeSummary).totalHours)}</strong></div></div></>:<p>Ingen arbetstid är registrerad i projektet ännu.</p>}</details>
 <details className="project-summary project-worktime-summary project-kilometer-summary"><summary className="project-worktime-toggle"><h3>Körsträcka i projektet</h3><strong>{new Intl.NumberFormat('sv-SE',{maximumFractionDigits:2}).format(projectKilometers)} km</strong></summary><p>Total registrerad körsträcka i projektet.</p></details>
 <section className="project-summary project-notes"><h3>Projektanteckningar</h3><p className="project-notes-hint">Anteckningar som hör till det här projektet. De följer med i PDF:en Visa arbetstid.</p><form onSubmit={saveProjectNote}><label htmlFor="project-note-draft">Ny anteckning</label><textarea id="project-note-draft" value={noteDraft} onChange={e=>setNoteDraft(e.target.value)} maxLength={10000} rows={4} placeholder="Skriv en projektanteckning…"/><button type="submit" className="primary-btn" disabled={documentBusy||!noteDraft.trim()}>{documentBusy?'Sparar…':'Spara anteckning'}</button></form>{projectNotes.length?<div className="project-note-list">{projectNotes.map(note=><article className="project-note-item" key={note.id}><header><span><b>{memberName(note.author_id)}</b><small>{new Date(note.created_at).toLocaleString('sv-SE')}</small></span>{(note.author_id===session.user.id||company.role==='admin')&&<button type="button" className="icon-button" aria-label="Ta bort anteckning" disabled={documentBusy} onClick={()=>deleteProjectNote(note)}><Trash2 size={15}/></button>}</header><p>{note.body}</p></article>)}</div>:<p className="project-notes-empty">Inga anteckningar har lagts till ännu.</p>}</section>
 {statusHistory.length>0&&<section className="project-summary project-status-history"><b>Projektets historik</b>{statusHistory.map(event=><div className="project-status-history-item" key={event.id}><span><strong>{event.status==='completed'?'Projekt avslutat':'Projekt återöppnat'}</strong><small>{new Date(event.created_at).toLocaleString('sv-SE')} · {memberName(event.changed_by)}</small></span>{event.note&&<p>{event.note}</p>}</div>)}</section>}
 <section className="project-summary"><b>Projektmedlemmar</b>
  <div className="project-member-list">{projectMembers.filter(member=>!isGlobalSuperuserUser(member.user_id)).map(member=><div key={member.user_id}><span>{memberName(member.user_id)}</span>{canManage&&<button type="button" className="icon-button" disabled={busy} aria-label={'Ta bort '+memberName(member.user_id)} onClick={()=>removeMember(member.user_id)}><Trash2 size={14}/></button>}</div>)}</div>
  {canManage&&<div className="project-member-add"><select value={memberToAdd} onChange={e=>setMemberToAdd(e.target.value)}><option value="">Välj person</option>{companyMembers.filter(member=>!isGlobalSuperuserUser(member.user_id)&&member.user_id!==session.user.id&&!projectMembers.some(projectMember=>projectMember.user_id===member.user_id)).map(member=><option key={member.user_id} value={member.user_id}>{member.full_name||'Användare'}</option>)}</select><button type="button" className="secondary-btn" disabled={busy||!memberToAdd} onClick={addMember}>Lägg till</button></div>}
 </section>
 {bundle.project.notes&&<section className="project-summary"><b>Projektanteckningar</b><p>{bundle.project.notes}</p></section>}
 {(bundle.facades.length>0||bundle.openings.length>0)&&<section className="project-facades"><div className="section-title"><h3>Fönster & dörrar</h3></div>
 <div className="facade-add"><label className="secondary-btn"><Camera size={16}/> Lägg till bilder<input type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" multiple onChange={upload} hidden disabled={busy}/></label></div>
 <details className="project-calculation-item project-facade-item">
 <summary>
  <span className="project-facade-preview">
   {bundle.facades[0]?.imageUrl?<img src={bundle.facades[0].imageUrl} alt="Förhandsvisning av fasad"/>:<span className="project-facade-empty">{bundle.facades[0]?'Bild saknas':'Ingen fasadbild'}</span>}
   <span><b>Fönster & dörrar</b><small>{bundle.facades.length} fasadbilder · {bundle.openings.length} öppningar</small></span>
  </span>
  <span>Visa resultat</span>
 </summary>
 <div className="project-facade-content">
 {bundle.facades.some(f=>!f.imageUrl)&&<p className="project-missing-image-warning">En eller flera fasadbilder saknas eller kan inte hämtas. Projektet och sparade mått är kvar; du kan fortfarande öppna och radera projektet.</p>}
 <p>Tryck på bilden där ett fönster eller en dörr sitter för att sätta en numrerad markering.</p>
 <div className="facade-grid">{bundle.facades.map(f=><section className="facade-card" key={f.id}>
 <div className="section-title"><h3>{facadeLabel(f.name)}</h3>{canManage&&<button className="icon-button" disabled={busy} onClick={async()=>{if(!window.confirm('Ta bort fasadbilden och dess markeringar?'))return;setBusy(true);try{await deleteFacade(f.id,company.id);await open(bundle.project.id)}catch(e){setError(e.message)}finally{setBusy(false)}}}><Trash2 size={16}/></button>}</div>
 {f.imageUrl?<div className="facade-photo-wrap" onClick={e=>place(e,f)}><img src={f.imageUrl} alt={f.name}/>{bundle.openings.filter(o=>o.facadeId===f.id).map(o=><span className="opening-pin" key={o.id} onClick={e=>e.stopPropagation()} style={{left:o.x+'%',top:o.y+'%'}}>{openingLabels[o.id]||o.number}</span>)}</div>:<div className="facade-photo-missing"><b>Fasadbilden saknas</b><span>Projektets markeringar och mått är bevarade nedan.</span></div>}
 {bundle.openings.filter(o=>o.facadeId===f.id).map(o=><div className="opening-row" key={o.id}><span>{openingLabels[o.id]||('#'+o.number)} · {o.type==='door'?'Dörr':'Fönster'} · {(Number(o.widthMm)/100).toLocaleString('sv-SE',{maximumFractionDigits:2})} × {(Number(o.heightMm)/100).toLocaleString('sv-SE',{maximumFractionDigits:2})} dm{o.notes?' · '+o.notes:''}</span>{canEditOpening(o)&&<><button className="secondary-btn opening-edit-action" disabled={busy} onClick={()=>editOpening(o)}><Edit2 size={14}/> Ändra modulmått</button><button className="icon-button" disabled={busy} aria-label="Ta bort markering" onClick={async()=>{if(!window.confirm('Ta bort markeringen?'))return;setBusy(true);try{await deleteOpening(o.id,company.id);await open(bundle.project.id)}catch(e){setError(e.message)}finally{setBusy(false)}}}><Trash2 size={14}/></button></>}</div>)}
 </section>)}</div>
 {pending&&<div className="project-opening-modal-backdrop" onClick={cancelOpening}><form className="opening-editor project-opening-modal" role="dialog" aria-modal="true" aria-labelledby="project-opening-editor-title" onSubmit={addOpening} onClick={e=>e.stopPropagation()}><div className="project-opening-modal-heading"><div><span className="project-opening-context">{pending.facadeName}</span><h3 id="project-opening-editor-title">{editingOpeningId?'Redigera':'Ny'} markering {editingOpeningId?(openingLabels[editingOpeningId]||'#'+pending.number):nextOpeningLabel(opening.type)}</h3></div><button type="button" className="icon-button" aria-label="Stäng" onClick={cancelOpening}><X size={18}/></button></div><label>Typ<select value={opening.type} onChange={e=>setOpening(x=>({...x,type:e.target.value}))}><option value="window">Fönster</option><option value="door">Dörr</option></select></label><label>Modulbredd (dm)<input type="text" inputMode="decimal" placeholder="t.ex. 14" required value={opening.widthDm} onChange={e=>setOpening(x=>({...x,widthDm:e.target.value}))}/></label><label>Modulhöjd (dm)<input type="text" inputMode="decimal" placeholder="t.ex. 12" required value={opening.heightDm} onChange={e=>setOpening(x=>({...x,heightDm:e.target.value}))}/></label><label>Anteckning<input value={opening.notes} onChange={e=>setOpening(x=>({...x,notes:e.target.value}))}/></label><div className="project-opening-modal-actions"><button className="primary-btn" disabled={busy}><Check size={16}/>{busy?'Sparar…':editingOpeningId?'Spara ändringar':'Spara markering'}</button><button type="button" className="secondary-btn" onClick={cancelOpening}><X size={16}/> Avbryt</button></div></form></div>}
 <div className="project-summary">{bundle.facades.length} fasadbilder · {bundle.openings.length} öppningar</div>
 <button className="secondary-btn" onClick={createFacadePdf} disabled={busy}><Printer size={16}/> Skapa PDF-underlag för Fönster & dörrar</button>
 <button type="button" className="secondary-btn project-edit-openings" onClick={()=>onEditOpenings?.(bundle.project.id)}><Edit2 size={16}/> Lägg till eller redigera fasadbilder</button>
 </div>
 </details>
 </section>}

 <section className="project-calculations"><div className="section-title"><h3>Beräkningar ({calculations.filter(item=>item.calculation_type!=='openings').length})</h3></div>
 {calculations.filter(item=>item.calculation_type!=='openings').length===0?<p>Inga övriga beräkningar är kopplade till projektet ännu.</p>:calculations.filter(item=>item.calculation_type!=='openings').map(item=><details className="project-calculation-item" key={item.id}><summary><span><b>{item.title||calculationLabel(item.calculation_type)}</b><small>{calculationLabel(item.calculation_type)} · {new Date(item.created_at).toLocaleDateString('sv-SE')} · Skapad av {memberName(item.user_id)}</small></span><span>Visa resultat</span></summary>{item.calculation_type==='time_estimate'?<TimeEstimateReadonlyDetails estimate={item}/>:<div className="project-calculation-full-details"><div className="metric-grid">{buildCalculationResultCards(item).map((card,index)=><div className="metric" key={card.label+index}><span>{card.label}</span><strong>{card.value}</strong></div>)}</div><ResultMetricCards cards={removeDuplicateDimensionCards(buildDimensionCards(item.input_values||{},item.result_values||{},item.calculation_type),buildCalculationResultCards(item))}/>{item.calculation_type==='openings'&&<div className="project-opening-measurements">{(item.input_values?.survey?.facades||[]).flatMap(f=>(f.objects||[]).map((o,index)=>({facade:f.label||'Fasad',label:(o.kind==='door'?'D':'F')+(o.number||index+1),width:o.width,height:o.height}))).filter(o=>o.width&&o.height).map(o=><div key={o.facade+'-'+o.label}><span>{o.label} · {o.facade}</span><strong>{o.width} × {o.height} dm</strong></div>)}</div>}</div>}<div className="project-calculation-actions"><button type="button" className="project-edit-calculation" disabled={busy} onClick={()=>onEditCalculation?.(item)}><Edit2 size={15}/> {item.calculation_type==='time_estimate'?'Redigera tidsuppskattning':'Redigera mått'}</button><button type="button" className="project-edit-calculation project-delete-calculation" disabled={busy} onClick={()=>removeCalculation(item)}><Trash2 size={15}/> Ta bort beräkning</button></div></details>)}
 </section>

 <section className="project-documents">
  <div className="section-title"><h3><FileText size={18}/> Ritningar och dokument ({documents.length})</h3></div>
  <p>Samla PDF-ritningar, Word- och Excel-filer och andra projektunderlag här.</p>
  <label className="secondary-btn project-document-upload"><Upload size={16}/> {documentBusy?'Laddar upp…':'Lägg till filer'}<input className="project-document-file-input" type="file" multiple disabled={documentBusy||busy} accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.jpg,.jpeg,.png,.webp,.heic,.heif,.dwg,.dxf,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,image/*" onChange={uploadDocuments}/></label>
  {documents.length===0?<p className="project-documents-empty">Inga dokument uppladdade ännu.</p>:<div className="project-document-list">{documents.map(document=><div className="project-document-row" key={document.id}>
   <button type="button" className="project-document-open" disabled={documentBusy} onClick={()=>openDocument(document)} aria-label={'Öppna '+document.file_name}>
    {isImageDocument(document)&&document.preview_url?<img className="project-document-thumbnail" src={document.preview_url} alt=""/>:<FileText size={21}/>}
    <span className="project-document-info"><b>{document.file_name}</b><small>{documentSize(document.file_size)} · {new Date(document.created_at).toLocaleDateString('sv-SE')} · Tryck för att öppna</small></span>
   </button>
   <button type="button" className="icon-button" title="Byt namn" aria-label="Byt namn" disabled={documentBusy} onClick={()=>renameDocument(document)}><Edit2 size={17}/></button>
   <button type="button" className="icon-button" title="Ladda ned" aria-label="Ladda ned fil" disabled={documentBusy} onClick={async()=>{const popup=window.open('about:blank','_blank');try{const url=await getProjectDocumentDownloadUrl(document);if(popup)popup.location.href=url;else window.location.href=url;}catch(e){if(popup)popup.close();setError(e.message)}}}><Download size={17}/></button>
   <button type="button" className="icon-button" title="Ta bort" aria-label="Ta bort fil" disabled={documentBusy} onClick={()=>removeDocument(document)}><Trash2 size={17}/></button>
  </div>)}</div>}
  {previewDocument&&previewUrl&&<div className="project-image-preview-backdrop" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget){setPreviewDocument(null);setPreviewUrl('')}}}><section className="project-image-preview" role="dialog" aria-modal="true" aria-label={previewDocument.file_name}><div><b>{previewDocument.file_name}</b><button type="button" className="icon-button" aria-label="Stäng bildvisning" onClick={()=>{setPreviewDocument(null);setPreviewUrl('')}}><X size={20}/></button></div><img src={previewUrl} alt={previewDocument.file_name}/></section></div>}
 </section>
 </>}
 {showCloseDialog&&bundle&&<div className="project-dialog-backdrop" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget&&!busy)setShowCloseDialog(false)}}><section className="project-close-dialog" role="dialog" aria-modal="true" aria-labelledby="project-close-title"><div className="project-close-dialog-heading"><h3 id="project-close-title">Avsluta projekt</h3><button type="button" className="icon-button" aria-label="Stäng" disabled={busy} onClick={()=>setShowCloseDialog(false)}><X size={18}/></button></div><p>Vill du lämna en kommentar om projektet? Kommentaren är frivillig.</p><label htmlFor="project-closure-note">Avslutsnotering</label><textarea id="project-closure-note" rows="4" maxLength="2000" value={closureNote} onChange={e=>setClosureNote(e.target.value)} placeholder="Exempel: Kunden nöjd med jobbet. Allt färdigställt enligt överenskommelse." disabled={busy}/><div className="project-close-dialog-actions"><button type="button" className="secondary-btn" disabled={busy} onClick={()=>setShowCloseDialog(false)}>Avbryt</button><button type="button" className="primary-btn" disabled={busy} onClick={()=>changeProjectStatus('completed')}>{busy?'Sparar…':'Avsluta projekt'}</button></div></section></div>}
 {error&&<p className="status-message">{error}</p>}
 </div>;
}
