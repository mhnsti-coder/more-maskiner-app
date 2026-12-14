import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import AuthGate from './AuthGate.jsx';
import HomeScreen from './HomeScreen.jsx';
import HelpPanel from './HelpPanel.jsx';
import FeedbackPanel from './FeedbackPanel.jsx';
import AdminMenu from './AdminMenu.jsx';
import CompanyMembersPanel from './CompanyMembersPanel.jsx';
import CompanyColleaguesPanel from './CompanyColleaguesPanel.jsx';
import ProfilePanel from './ProfilePanel.jsx';
import SuperuserPanel from './SuperuserPanel.jsx';
import Interninfo from './Interninfo.jsx';
import GlobalInterninfo from './GlobalInterninfo.jsx';
import ProjectsWorkspace from './ProjectsWorkspace.jsx';
import { listProjects, saveProject } from './projectStore.js';
import CompanyInsightWorkspace from './CompanyInsightWorkspace.jsx';
import OpeningsSurvey from './OpeningsSurvey.jsx';
import FenceCladdingCalculator from './FenceCladdingCalculator.jsx';
import SaveDestinationPanel from './SaveDestinationPanel.jsx';
import { emptyProjectDraft, projectLabel } from './ProjectCreationFields.jsx';
import TimeEstimateCalculator from './TimeEstimateCalculator.jsx';
import ProjectDiary from './ProjectDiary.jsx';
import { supabase } from './supabase.js';
import { BYGGKALK_PDF_MARK } from './byggkalkPdfMark.js';
import { downloadReportPdf, downloadSavedCalculationsPdf } from './pdfExport.js';
import { buildCalculationPresentation } from './calculationPresentation.js';
import { buildDimensionCards, ResultMetricCards } from './CalculationResultCards.jsx';
import {
  ArrowLeft, ArrowUpRight, Calculator, Check, ChevronRight, ClipboardList, MessageSquare,
  Download, Hammer, Layers, Menu, Plus, Printer, RefreshCw, Ruler, Save, Search,
  Settings2, Trash2, Triangle, Wallet, X, FolderOpen, LogOut, BookOpen, ChevronDown, Shield, KeyRound, Bell, Users, UserRound
} from 'lucide-react';
import {
  MATERIAL_TABLES, BLOCK_TABLES, ROOF_TYPES, TRALL_LENGTHS_M, TRALL_SCREW, STANDARD_STOCK_LENGTHS_M, ROOF_STOCK_LENGTHS_M,
  calculateMaterialFromWorkbook, calculateVirkesSurfaces, calculateAdditionalTimber, calculateRoof, calculateTrall, calculateRevealAndTrimRows,
  calculateCubicConversion, calculatePercent, calculateSupplierComparison, calculateStructureTimber,
  numberValue
} from './calculationEngine.js';
import { adaptMaterialRules } from './materialRules.js';
import './style.css';
import './legacy.css';

const isInterninfoRecipient = (post,userId,isSuperuser=false) => {
  if(post.author_id===userId)return false;
  if(post.recipient_scope==='selected')return (post.recipient_user_ids||[]).includes(userId);
  if(post.recipient_scope==='superuser')return isSuperuser;
  return true;
};
const fmt = (n, d=2) => Number.isFinite(Number(n)) ? new Intl.NumberFormat('sv-SE',{maximumFractionDigits:d}).format(Number(n)) : '–';
const money = n => `${fmt(n,2)} kr`;
const toNum = v => v === '' ? '' : Number(String(v).replace(',','.'));
const initial = {
  openings: { projectName:'', rows:[{id:'opening-1',kind:'window',width:'12',height:'12',count:'1',trimWidth:'95'}] },
  material: { group:'ohyvlat', item:'100', area:'', length:'4.8', waste:'10' },
  wall: { group:'reglarCc', stock:'3', waste:'10', surfaces:[{id:'surface-1',label:'Vägg 1',selection:'600',length:'',height:'',gable:false,hasSyll:true,hasHammarband:false,hasBarlina:false}], additionalTimber:[] },
  roof: { type:'Betong', mode:'dimensions', ridge:'', slope:'', area:'', batten:'4.8', strapping:'3.6', loose:'4.8', board:'3.6', roofingMode:'none', looseRoofingUnit:'percent', looseRoofingPercent:'100', looseRoofingAreaM2:'0', roofingBoardsUnit:'percent', roofingBoardsPercent:'100', roofingBoardsAreaM2:'0' },
  trall: { dimension:'28x120', long:'', short:'', boardLength:'', waste:'10' },
  trim: { rows:[{id:'trim-1',kind:'window',width:'12',height:'12',count:'1',trimWidth:'95'}] },
  cubic: { thickness:'45', width:'120', length:'3.6', volume:'1' },
  percent: { amount:'', percent:'', mode:'decrease' },
  project: { customer:'', suppliers:[{name:'Leverantör 1',rows:[{article:'',quantity:'',price:'',freight:''}]},{name:'Leverantör 2',rows:[{article:'',quantity:'',price:'',freight:''}]}] }
};
const tools = [
  ['material','Materialåtgång','Virkesdimensioner, skivor, skruv och byggmaterial','layers'],
  ['wall','Reglar, stomme & panel','Reglar, stomme och panel för flera väggar och gavlar – inklusive kompletterande virke.','ruler'],
  ['roof','Takberäkning','Takpannor, nock, läkt och råspont','triangle'],
  ['trall','Trall','Trallbrädor, bjälkar och skruv','hammer'],
  ['trim','Smyg & foder','Beräkna smyg och foder','clipboard'],
  ['openings','Fönster & dörrar','Fotografera fasader och markera öppningar','ruler'],
  ['fence','Staket & panel','Staket och panel med lockläkt','ruler'],
  ['time-estimate','Tidsuppskattning','Beräkna arbetstid för projekt','calculator']
];
const tableGroups = [
  ['ohyvlat','Ohyvlat virke'],['hyvlat','Hyvlat virke'],['spontat','Spontat virke'],['panel','Panel'],
  ['reglarCc','Reglar c/c'],['massivtTragolv','Massivt trägolv'],['golvskruv','Golvskruv'],['skruvPerM2','Skruv per m²'],
  ['markdistanser','Markdistanser'],['skivor','Skivmaterial'],['puts','Puts'],['skalblock','Skalblock'],
  ['lattklinker','Lättklinkerblock'],['isolerblock','Isolerblock'],['ergotherm','Ergotherm'],['lattbetong','Lättbetong'],['betonghalsten','Betonghålsten'],['tegel','Tegel'],['glasbetong','Glasbetong']
];
const tableFor = (key, materialTables = MATERIAL_TABLES) => materialTables[key] || BLOCK_TABLES[key] || [];
const itemLabel = (key,row) => key==='ohyvlat'||key==='hyvlat'||key==='spontat'||key==='reglarCc' ? `${row[0]} mm` : String(row[0]);

function Field({label,value,onChange,unit,type='number',step='0.01',placeholder,children}) {
  // Text input + decimal keyboard accepts both Swedish comma and decimal point.
  return <label className="field"><span>{label}{unit && <small>{unit}</small>}</span>{children || <input type={type==='number'?'text':type} inputMode={type==='number'?'decimal':undefined} step={step} value={value} placeholder={placeholder||'Ange värde'} onChange={e=>onChange(e.target.value)} />}</label>;
}
function Select({label,value,onChange,options}) { return <label className="field"><span>{label}</span><select value={value} onChange={e=>onChange(e.target.value)}>{options.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>; }
function Metric({label,value,sub}) { return <div className="metric"><span>{label}</span><strong>{value}</strong>{sub&&<small>{sub}</small>}</div>; }
function ResultPanel({title,children,actions}) { return <section className="result-panel"><div className="result-head"><div><span className="eyebrow">RESULTAT</span><h2>{title}</h2></div>{actions}</div>{children}</section>; }


function buildPurchaseRows(tool,input,result){
  const rows=[];
  const add=(name,quantity,unit='st',note='')=>{if(quantity!==undefined&&quantity!==null&&quantity!==''&&Number(quantity)!==0)rows.push([name,fmt(quantity,unit==='st'?0:2)+' '+unit+(note?' · '+note:'')]);};
  if(tool==='material'){
    const selectedRow=tableFor(input.group).find(row=>String(row[0])===String(input.item));
    const materialName=selectedRow?itemLabel(input.group,selectedRow):String(input.item||'Material');
    if(result.kind==='boards')add(materialName,result.recommendedBoards,'st','à '+fmt(result.boardLengthM,2)+' m');
    else if(result.kind==='linear')add(materialName,result.recommendedLpm,'löpm');
    else if(result.kind==='sheets')add(materialName,result.recommendedSheets,'st');
    else if(result.kind==='count')add(materialName,result.recommendedCount,'st');
    else if(result.kind==='weight')add(materialName,result.recommendedKg,'kg');
    else if(result.kind==='blocks') {add(materialName,result.recommendedBlocks,'st');add('Torrbruk',result.mortarKg,'kg');}
    else if(result.kind==='skalblock') {add(materialName,result.recommendedBlocks,'st');add('Betong',result.concreteLitres,'liter');add('Vertikal armering',result.verticalRebarLpm,'löpm');add('Horisontell armering',result.horizontalRebarLpm,'löpm');}
  }else if(tool==='wall'){
    const groupLabels={reglarCc:'Reglar',spontat:'Spontat virke',panel:'Panelbrädor',ohyvlat:'Ohyvlat virke',hyvlat:'Hyvlat virke'};
    result.rows?.forEach(row=>add((groupLabels[input.group]||'Virke')+' – '+row.selection,row.recommendedPieces,'st','à '+fmt(result.stockLengthM,2)+' m'));
    result.structureLpm?.rows?.forEach(row=>add(row.label,row.purchaseCount,'st','à '+fmt(result.structureLpm.stockLengthM,2)+' m'));
    result.additionalTimber?.rows?.forEach(row=>add(row.label,row.count,'st','à '+fmt(row.lengthM,2)+' m'));
  }else if(tool==='roof'){
    add('Takpannor',result.tileCount);add('Takpannor – hela pallar',result.purchasePallets,'pall');
    if(result.ridgeCount!==null)add('Nockpannor',result.ridgeCount);
    add('Ströläkt',result.strapping.pieces,'st','à '+fmt(result.strapping.pieceLengthM,2)+' m');
    add('Bärläkt',result.batten.pieces,'st','à '+fmt(result.batten.pieceLengthM,2)+' m');
    add('Takarea',result.areaM2,'m²');
    if(result.looseRoofing.percent>0)add('Lös råspont',result.looseRoofing.pieces,'st',`à ${fmt(result.looseRoofing.pieceLengthM,2)} m · ${fmt(result.looseRoofing.areaM2)} m² (${fmt(result.looseRoofing.percent,0)} %)`);
    if(result.roofingBoards.percent>0)add('Råspontluckor',result.roofingBoards.pieces,'st',`à ${fmt(result.roofingBoards.pieceLengthM,2)} m · ${fmt(result.roofingBoards.areaM2)} m² (${fmt(result.roofingBoards.percent,0)} %)`);
  }else if(tool==='trall'){
    result.recommendedStockCounts?.forEach(row=>add('Trallbrädor '+fmt(input.dimension)+' mm',row.purchaseCount,'st','à '+fmt(row.boardLengthM,1)+' m'));
    add('Bjälkar',result.joists,'st','c/c '+result.ccMm+' mm');add('Trallskruv',result.recommendedScrews,'st');
  }else if(tool==='trim'){
    add('Foder',result.recommendedTrimLpm,'löpmeter','inklusive beräknat tillägg');add('Smyg',result.revealLpm,'löpmeter','sammanlagd längd');
  }else if(tool==='openings'){
    add('Foder',result.recommendedTrimLpm,'löpmeter','rekommenderad mängd');add('Smyg',result.revealLpm,'löpmeter','sammanlagd längd');
  }else if(tool==='fence'){
    add('Staketbrädor',result.boards?.recommendedStockLengths||result.boards?.recommendedPurchaseCount||result.boards?.pieces,'st','dimension enligt beräkningen');
    add('Lockläkt',result.battens?.recommendedStockLengths||result.battens?.recommendedPurchaseCount||result.battens?.pieces,'st');
  }
  return rows;
}
function pdfInputDetails(tool,input,result){
  if(tool==='wall')return {virkesgrupp:input.group,virkeslangd:input.stock+' m',spill:input.waste+' %',ytor:(input.surfaces||[]).map((r,i)=>({yta:'Vägg/gavel '+(i+1),langd:r.length+' m',hojd:r.height+' m',dimensionEllerCc:r.selection+' mm',gavel:r.gable?'Ja':'Nej'}))};
  if(tool==='roof')return {takpannetyp:input.type,berakningssatt:input.mode==='area'?'Angiven takyta':'Takmått',nocklangd:input.ridge+' m',takfotTillNock:input.slope+' m',takarea:input.area+' m²',valdaInkopslangder:{strolakt:input.strapping+' m',barlakt:input.batten+' m',raspont:input.loose+' m',raspontlucka:input.board+' m'}};
  if(tool==='trall')return {dimension:input.dimension+' mm',valdStandardlangd:(result?.selectedStockLengthM??input.boardLength??'–')+' m',langSida:input.long+' m',kortSida:input.short+' m',spill:(input.waste??10)+' %'};
  if(tool==='fence')return input;
  if(tool==='trim')return {fonsterOchDorrar:(input.rows||[]).map((r,i)=>({rad:i+1,typ:r.kind==='door'?'Dörr':'Fönster',bredd:r.width+' dm',hojd:r.height+' dm',antal:r.count,foderbredd:r.trimWidth+' mm'}))};
  return input;
}
function pdfResultDetails(tool,result,input){
  if(tool==='wall')return {totalYta:result.totalAreaM2+' m²',beraknadLopmeter:result.totalExcelLpm,rekommenderadeInkopslangder:result.recommendedPurchaseCount,spill:result.wastePercent+' %',ytor:result.rows?.map(r=>({yta:r.label,area:r.areaM2+' m²',beraknadLopmeter:r.excelLpm,antalLangder:r.excelPieces,medSpill:r.excelWithWaste}))};
  if(tool==='roof')return {takarea:result.areaM2+' m²',antalTakpannor:result.tileCount,helaPallar:result.purchasePallets,nockpannor:result.ridgeCount,stralaktLopmeter:result.strapping.totalLpm,barlaktLopmeter:result.batten.totalLpm};
  if(tool==='trall'){const selectedAlternative=result.alternatives?.find(option=>Number(option.boardLengthM)===Number(result.selectedStockLengthM));return {brädorPerRad:result.rowCount,valdStandardlängd:result.selectedStockLengthM+' m',spillpåslag:result.wastePercent+' %',inköp:result.totalPurchaseCount+' st',spillFörValdLängd:selectedAlternative?.wasteLpm===null||selectedAlternative?.wasteLpm===undefined?'–':selectedAlternative.wasteLpm.toFixed(2)+' m',spillProcentFörValdLängd:selectedAlternative?.wastePercentOfPurchase===null||selectedAlternative?.wastePercentOfPurchase===undefined?'–':selectedAlternative.wastePercentOfPurchase.toFixed(1)+' %',bjälkar:result.joists,cC:result.ccMm+' mm',skruv:result.recommendedScrews+' st'};}
  if(tool==='trim')return {totalSmyg:result.revealLpm+' löpm',beraknatFoder:result.excelTrimLpm+' löpm',rekommenderatFoder:result.recommendedTrimLpm+' löpm'};
  return result;
}

function App({company,session,onSignOut,onChangePassword}){
  const [active,setActive]=useState('home');
  const [fenceMode,setFenceMode]=useState('fence');
  const [fenceDraft,setFenceDraft]=useState(null);
  const [fenceRecordId,setFenceRecordId]=useState('');
  const [fenceTitle,setFenceTitle]=useState('');
  const [projectView,setProjectView]=useState(false);
  const [openingProjectId,setOpeningProjectId]=useState('');
  const [openingDraft,setOpeningDraft]=useState(null);
  const [openingRecordId,setOpeningRecordId]=useState('');
  const [timeEstimateDraft,setTimeEstimateDraft]=useState(null);
  const [timeEstimateRecordId,setTimeEstimateRecordId]=useState('');
  const [showAdmin,setShowAdmin]=useState(false);
  const [members,setMembers]=useState(false);
  const [showColleagues,setShowColleagues]=useState(false);
  const [showProfile,setShowProfile]=useState(false);
  const [showSuperuser,setShowSuperuser]=useState(false);
  const [showSuperuserMenu,setShowSuperuserMenu]=useState(false);
  const [showAccountMenu,setShowAccountMenu]=useState(false);
  const [isSuperuser,setIsSuperuser]=useState(false);
  const [memberPreview,setMemberPreview]=useState(false);
  const [activeCompanyInsight,setActiveCompanyInsight]=useState(null);
  const effectiveCompany = memberPreview ? { ...company, role: 'member' } : company;
  useEffect(()=>{
    if(!showAccountMenu&&!showSuperuserMenu)return;
    const closeMenusOnOutsideClick=event=>{
      if(!event.target.closest('.superuser-menu-wrap')){
        setShowAccountMenu(false);
        setShowSuperuserMenu(false);
      }
    };
    document.addEventListener('click',closeMenusOnOutsideClick);
    return()=>document.removeEventListener('click',closeMenusOnOutsideClick);
  },[showAccountMenu,showSuperuserMenu]);
  const [data,setData]=useState(initial);
  const [saved,setSaved]=useState([]);
  const [companyMembers,setCompanyMembers]=useState([]),[savedOwnerFilter,setSavedOwnerFilter]=useState('mine');
  const [savedProjects,setSavedProjects]=useState([]);
  const [unreadInterninfoCount,setUnreadInterninfoCount]=useState(0);
  const [globalUnreadInterninfoCount,setGlobalUnreadInterninfoCount]=useState(0);
  const refreshUnreadInterninfo=async()=>{
    const {data:posts,error:postsError}=await supabase.from('interninfo_posts').select('id,author_id,recipient_scope,recipient_user_ids').eq('company_id',company.id);
    if(postsError){setUnreadInterninfoCount(0);return;}
    const recipients=(posts||[]).filter(post=>isInterninfoRecipient(post,session.user.id,isSuperuser));
    if(!recipients.length){setUnreadInterninfoCount(0);return;}
    const {data:receipts,error:receiptsError}=await supabase.from('interninfo_reads').select('post_id').eq('user_id',session.user.id).in('post_id',recipients.map(post=>post.id));
    if(receiptsError){setUnreadInterninfoCount(0);return;}
    const readIds=new Set((receipts||[]).map(row=>row.post_id));
    setUnreadInterninfoCount(recipients.filter(post=>!readIds.has(post.id)).length);
  };
  const [materialRules,setMaterialRules]=useState({materialTables:MATERIAL_TABLES,trallScrew:TRALL_SCREW,loadedRuleCount:0});
  const [materialRulesError,setMaterialRulesError]=useState('');
  useEffect(()=>{
    let alive=true;
    const loadUnread=async()=>{
      const {data:posts,error:postsError}=await supabase.from('interninfo_posts').select('id,author_id,recipient_scope,recipient_user_ids').eq('company_id',company.id);
      if(!alive)return;
      if(postsError){setUnreadInterninfoCount(0);return;}
      const recipients=(posts||[]).filter(post=>isInterninfoRecipient(post,session.user.id,isSuperuser));
      if(!recipients.length){setUnreadInterninfoCount(0);return;}
      const {data:receipts,error:receiptsError}=await supabase.from('interninfo_reads').select('post_id').eq('user_id',session.user.id).in('post_id',recipients.map(post=>post.id));
      if(!alive)return;
      if(receiptsError){setUnreadInterninfoCount(0);return;}
      const readIds=new Set((receipts||[]).map(row=>row.post_id));
      setUnreadInterninfoCount(recipients.filter(post=>!readIds.has(post.id)).length);
    };
    loadUnread();
    const channel=supabase.channel('interninfo-home-'+company.id).on('postgres_changes',{event:'*',schema:'public',table:'interninfo_posts',filter:'company_id=eq.'+company.id},loadUnread).on('postgres_changes',{event:'*',schema:'public',table:'interninfo_reads',filter:'user_id=eq.'+session.user.id},loadUnread).subscribe();
    const onFocus=()=>loadUnread();
    window.addEventListener('focus',onFocus);
    return()=>{alive=false;window.removeEventListener('focus',onFocus);supabase.removeChannel(channel);};
  },[company.id,session.user.id,isSuperuser]);
  useEffect(()=>{let alive=true;supabase.from('build_saved_calculations').select('*').eq('company_id',company.id).order('created_at',{ascending:false}).then(({data,error})=>{if(!alive)return;if(error)setError(error.message);else setSaved((data||[]).map(row=>({id:row.id,title:row.title,tool:row.calculation_type,toolName:tools.find(t=>t[0]===row.calculation_type)?.[1]||row.calculation_type,userId:row.user_id,data:row.input_values,result:row.result_values,createdAt:row.created_at,projectId:row.project_id||''})));});return()=>{alive=false};},[company.id]);
  useEffect(()=>{let alive=true;supabase.from('company_members').select('user_id,full_name').eq('company_id',company.id).then(({data,error})=>{if(alive)setCompanyMembers(error?[]:(data||[]));});return()=>{alive=false};},[company.id]);
  useEffect(()=>{let alive=true;listProjects(company.id).then(rows=>{if(alive)setSavedProjects(rows||[]);}).catch(()=>{if(alive)setSavedProjects([]);});return()=>{alive=false};},[company.id]);
  useEffect(()=>{
    let alive=true;
    supabase.rpc('is_superuser').then(({data,error})=>{
      if(alive)setIsSuperuser(!error&&data===true);
    });
    return()=>{alive=false};
  },[]);
  useEffect(()=>{
    if(!isSuperuser)return;
    let alive=true;
    const loadGlobalUnread=async()=>{
      const {data:posts,error:postsError}=await supabase.from('interninfo_posts').select('id,author_id,recipient_scope,recipient_user_ids');
      if(!alive)return;
      if(postsError){setGlobalUnreadInterninfoCount(0);return;}
      const incoming=(posts||[]).filter(post=>isInterninfoRecipient(post,session.user.id,isSuperuser));
      if(!incoming.length){setGlobalUnreadInterninfoCount(0);return;}
      const {data:receipts,error:receiptsError}=await supabase.from('interninfo_reads').select('post_id').eq('user_id',session.user.id).in('post_id',incoming.map(post=>post.id));
      if(!alive)return;
      if(receiptsError){setGlobalUnreadInterninfoCount(0);return;}
      const readIds=new Set((receipts||[]).map(row=>row.post_id));
      setGlobalUnreadInterninfoCount(incoming.filter(post=>!readIds.has(post.id)).length);
    };
    loadGlobalUnread();
    const channel=supabase.channel('interninfo-global-unread-'+session.user.id)
      .on('postgres_changes',{event:'*',schema:'public',table:'interninfo_posts'},loadGlobalUnread)
      .on('postgres_changes',{event:'*',schema:'public',table:'interninfo_reads',filter:'user_id=eq.'+session.user.id},loadGlobalUnread)
      .subscribe();
    const onFocus=()=>loadGlobalUnread();
    window.addEventListener('focus',onFocus);
    return()=>{alive=false;window.removeEventListener('focus',onFocus);supabase.removeChannel(channel);};
  },[isSuperuser,session.user.id]);
  useEffect(()=>{
    let alive=true;
    if(!supabase){setMaterialRulesError('Supabase är inte konfigurerat. Visar de inbyggda materialtabellerna.');return()=>{alive=false};}
    supabase.from('build_material_rules').select('category,item_name,dimension,rate,details,is_active,sort_order').eq('is_active',true).order('sort_order',{ascending:true}).then(({data,error})=>{
      if(!alive)return;
      if(error){setMaterialRulesError('Databasens materialregler kunde inte läsas. Visar de inbyggda materialtabellerna tills vidare.');return;}
      try{setMaterialRules(adaptMaterialRules(data||[]));setMaterialRulesError('');}
      catch(e){setMaterialRulesError('Databasens materialregler kunde inte tolkas. Visar arbetsbokens inbyggda tabeller tills vidare.');}
    });
    return()=>{alive=false};
  },[]);
  const [title,setTitle]=useState('');
  const [marking,setMarking]=useState('');
  const [editingCalculationId,setEditingCalculationId]=useState('');
  const [showSaved,setShowSaved]=useState(false);
  const [search,setSearch]=useState('');
  const [error,setError]=useState('');
  const [mobileMenu,setMobileMenu]=useState(false);
  const [showHelp,setShowHelp]=useState(false);
  const [showFeedback,setShowFeedback]=useState(false);
  const update=(section,key,value)=>{setError('');setData(d=>({...d,[section]:{...d[section],[key]:value}}));};
  const changeActiveTool=id=>{setSelectedProjectId('');setProjectSaveStatus('');setSavedProjectSaveKey('');setEditingCalculationId('');setTitle('');setMarking('');setActive(id);};
  const updateWallSurface=(id,key,value)=>{setError('');setData(x=>({...x,wall:{...x.wall,surfaces:x.wall.surfaces.map(row=>row.id===id?{...row,[key]:value}:row)}}));};
  const addWallSurface=()=>{setError('');setData(x=>({...x,wall:{...x.wall,surfaces:[...x.wall.surfaces,{id:`surface-${Date.now()}`,label:`Vägg ${x.wall.surfaces.length+1}`,selection:String(x.wall.surfaces.at(-1)?.selection??x.wall.surfaces[0]?.selection??tableFor(x.wall.group,materialRules.materialTables)[0]?.[0]??''),length:'',height:'',gable:false,hasSyll:true,hasHammarband:false,hasBarlina:false}]}}));};
  const removeWallSurface=id=>{setError('');setData(x=>({...x,wall:{...x.wall,surfaces:x.wall.surfaces.filter(row=>row.id!==id)}}));};
  const updateAdditionalTimber=(id,key,value)=>{setError('');setData(x=>({...x,wall:{...x.wall,additionalTimber:(x.wall.additionalTimber||[]).map(row=>row.id===id?{...row,[key]:value}:row)}}));};
  const addAdditionalTimber=()=>{setError('');setData(x=>({...x,wall:{...x.wall,additionalTimber:[...(x.wall.additionalTimber||[]),{id:`extra-${Date.now()}`,label:'',count:'',lengthM:x.wall.stock||'3'}]}}));};
  const removeAdditionalTimber=id=>{setError('');setData(x=>({...x,wall:{...x.wall,additionalTimber:(x.wall.additionalTimber||[]).filter(row=>row.id!==id)}}));};
  const updateTrimRow=(id,key,value)=>{setError('');setData(x=>({...x,trim:{...x.trim,rows:x.trim.rows.map(row=>row.id===id?{...row,[key]:value}:row)}}));};
  const addTrimRow=()=>{setError('');setData(x=>({...x,trim:{...x.trim,rows:[...x.trim.rows,{id:`trim-${Date.now()}`,kind:'window',width:'',height:'',count:'1',trimWidth:'95'}]}}));};
  const removeTrimRow=id=>{setError('');setData(x=>({...x,trim:{...x.trim,rows:x.trim.rows.filter(row=>row.id!==id)}}));};
  const d=data[active] || {};
  const calculation=useMemo(()=>{
    try{
      if(active==='openings'&&d.rows?.some(row=>[row.width,row.height,row.count].some(value=>String(value??'').trim()!==''))) return {result:calculateRevealAndTrimRows({rows:d.rows.map(row=>({id:row.id,label:row.kind==='door'?'Dörr':'Fönster',kind:row.kind,widthDm:row.width,heightDm:row.height,count:row.count,trimWidthMm:row.trimWidth}))})};
      if(active==='material'){
        const rows=tableFor(d.group,materialRules.materialTables); const row=rows.find(r=>String(r[0])===String(d.item)); if(!row||!d.area)return {result:null};
        return {result:{...calculateMaterialFromWorkbook({group:d.group,row,areaM2:d.area,boardLengthM:d.length,wastePercent:d.waste||0}),type:'material'}};
      }
      if(active==='wall'&&d.surfaces.some(row=>row.length!==''||row.height!=='')) { const base=calculateVirkesSurfaces({group:d.group,surfaces:d.surfaces.map((row,index)=>({id:row.id,label:`Vägg ${index+1}`,selection:row.selection,lengthM:row.length,heightM:row.height,isGable:row.gable})),stockLengthM:d.stock,wastePercent:d.waste,materialTables:materialRules.materialTables}); const structureLpm=d.group==='reglarCc'?calculateStructureTimber({lengths:{syll:d.surfaces.reduce((sum,row)=>sum+(row.hasSyll!==false?(Number(String(row.length||'').replace(',','.'))||0):0),0),hammarband:d.surfaces.reduce((sum,row)=>sum+(row.hasHammarband?(Number(String(row.length||'').replace(',','.'))||0):0),0),barlina:d.surfaces.reduce((sum,row)=>sum+(row.hasBarlina?(Number(String(row.length||'').replace(',','.'))||0):0),0)},stockLengthM:d.stock,wastePercent:d.waste}):null; return {result:{...base,additionalTimber:d.group==='reglarCc'?calculateAdditionalTimber(d.additionalTimber||[]):null,structureLpm}}; }
      if(active==='roof') {
        const ready=d.mode==='area'?Boolean(d.area):Boolean(d.ridge&&d.slope);
        if(!ready) return {result:null};
        return {result:calculateRoof({roofType:d.type,ridgeLengthM:d.ridge,eaveToRidgeM:d.slope,knownAreaM2:d.mode==='area'?d.area:undefined,battenLengthM:d.batten,strappingLengthM:d.strapping,looseRoofingLengthM:d.loose,roofBoardLengthM:d.board,roofingMode:d.roofingMode||'none',looseRoofingUnit:d.looseRoofingUnit||'percent',looseRoofingPercent:d.looseRoofingPercent??100,looseRoofingAreaM2:d.looseRoofingAreaM2??0,roofingBoardsUnit:d.roofingBoardsUnit||'percent',roofingBoardsPercent:d.roofingBoardsPercent??100,roofingBoardsAreaM2:d.roofingBoardsAreaM2??0})};
      }
      if(active==='trall'&&d.long&&d.short) {
        const alternatives=TRALL_LENGTHS_M.map(length=>{
          try {
            const candidate=calculateTrall({dimension:d.dimension,longSideM:d.long,shortSideM:d.short,wastePercent:d.waste??10,boardLengthM:length,screwTable:materialRules.trallScrew});
            const installedLpm=candidate.layoutRows.reduce((sum,row)=>sum+row.pieces.reduce((n,p)=>n+p.cutLengthM,0),0);
            const wasteLpm=Math.max(0,candidate.totalPurchasedLpm-installedLpm);
            const wastePercentOfPurchase=candidate.totalPurchasedLpm?100*wasteLpm/candidate.totalPurchasedLpm:0;
            return {boardLengthM:length,result:candidate,wasteLpm,wastePercentOfPurchase,error:''};
          } catch(error) { return {boardLengthM:length,result:null,wasteLpm:null,wastePercentOfPurchase:null,error:error.message||'Kan inte beräknas'}; }
        });
        const valid=alternatives.filter(option=>option.result);
        const best=[...valid].sort((a,b)=>a.wasteLpm-b.wasteLpm||a.result.totalPurchaseCount-b.result.totalPurchaseCount||a.boardLengthM-b.boardLengthM)[0];
        if(!best)return {result:null,error:'Ingen av standardlängderna fungerar för dessa mått.'};
        const selected=valid.find(option=>String(option.boardLengthM)===String(d.boardLength))||best;
        return {result:{...selected.result,selectedStockLengthM:selected.boardLengthM,bestStockLengthM:best.boardLengthM,alternatives}};
      }
      if(active==='trim'&&d.rows?.some(row=>[row.width,row.height,row.count].some(value=>String(value??'').trim()!==''))) return {result:calculateRevealAndTrimRows({rows:d.rows.map(row=>({id:row.id,label:row.kind==='door'?'Dörr':'Fönster',kind:row.kind,widthDm:row.width,heightDm:row.height,count:row.count,trimWidthMm:row.trimWidth}))})};
      if(active==='cubic'&&d.thickness&&d.width&&d.length) return {result:calculateCubicConversion({thicknessMm:d.thickness,widthMm:d.width,pieceLengthM:d.length,volumeM3:d.volume||1})};
      if(active==='percent'&&d.amount!==''&&d.percent!=='') return {result:calculatePercent({amount:d.amount,percent:d.percent,mode:d.mode})};
      if(active==='project'){
        const has=d.suppliers.some(s=>s.rows.some(r=>r.article&&r.quantity!==''&&r.price!==''));
        if(has) {
          const suppliers=d.suppliers.map(s=>({
            name:s.name,
            rows:s.rows.filter(r=>r.article||r.quantity||r.price||r.freight).map(r=>({
              article:r.article, quantity:r.quantity||0, unitPrice:r.price||0, freight:r.freight||0
            }))
          }));
          return {result:calculateSupplierComparison(suppliers)};
        }
      }
      return {result:null};
    }catch(e){return {result:null,error:e.message||'Kontrollera inmatningen.'}}
  },[active,d]);
  const result=calculation.result;
  const selectedTool=tools.find(t=>t[0]===active);
  const saveCurrent=async()=>{
    if(!result){setError(calculation.error||'Fyll i de uppgifter som behövs innan du sparar.');return;}
    setSavingToProject(true);setError('');setProjectSaveStatus('');
    try{
      const payload={title:title.trim()||selectedTool[1],calculation_type:active,input_values:{...d,marking:marking.trim()},result_values:result,project_id:null};
      const response=editingCalculationId
        ? await supabase.from('build_saved_calculations').update(payload).eq('id',editingCalculationId).eq('company_id',company.id).select('*').single()
        : await supabase.from('build_saved_calculations').insert({company_id:company.id,user_id:session.user.id,...payload}).select('*').single();
      const {data:row,error}=response;if(error)throw error;
      const entry={id:row.id,title:row.title,tool:row.calculation_type,toolName:selectedTool[1],userId:row.user_id||session.user.id,data:row.input_values,result:row.result_values,createdAt:row.created_at,projectId:''};
      setSaved(rows=>[entry,...rows.filter(item=>item.id!==row.id)]);
      setData(current=>({...current,[active]:initial[active]}));setSelectedProjectId('');setTitle('');setMarking('');setEditingCalculationId('');setNewProject(emptyProjectDraft());setSavedProjectSaveKey('');setError('');
      setProjectSaveStatus('Beräkningen är sparad i Sparade beräkningar.');
    }catch(error){setError('Beräkningen kunde inte sparas: '+(error.message||'Okänt fel'));}
    finally{setSavingToProject(false);}
  };
  const [selectedProjectId,setSelectedProjectId]=useState('');
  const [showCreateProject,setShowCreateProject]=useState(false);
  const [newProject,setNewProject]=useState(emptyProjectDraft());
  const [creatingProject,setCreatingProject]=useState(false);
  const [savingToProject,setSavingToProject]=useState(false);
  const [projectSaveStatus,setProjectSaveStatus]=useState('');
  const [savedProjectSaveKey,setSavedProjectSaveKey]=useState('');
  const currentProjectSaveKey=selectedProjectId&&result?JSON.stringify([company.id,selectedProjectId,active,d,result]):'';
  const currentCalculationAlreadySaved=Boolean(currentProjectSaveKey&&savedProjectSaveKey===currentProjectSaveKey);
  const saveCurrentToProject=async()=>{
    if(!result){setProjectSaveStatus(calculation.error||'Fyll i uppgifterna innan du sparar till projekt.');return;}
    if(!selectedProjectId){setProjectSaveStatus('Välj ett projekt först.');return;}
    setSavingToProject(true);setProjectSaveStatus('');
    try{
      const payload={title:title.trim()||selectedTool[1],calculation_type:active,input_values:{...d,marking:marking.trim()},result_values:result,project_id:selectedProjectId};
      const response=editingCalculationId
        ? await supabase.from('build_saved_calculations').update(payload).eq('id',editingCalculationId).eq('company_id',company.id).select('*').single()
        : await supabase.from('build_saved_calculations').insert({company_id:company.id,user_id:session.user.id,...payload}).select('*').single();
      const {data:row,error}=response;
      if(error)throw error;
      setSaved(rows=>rows.filter(item=>item.id!==row.id));
      const savedProjectName=savedProjects.find(project=>project.id===selectedProjectId)?.name||'';
      setData(current=>({...current,[active]:initial[active]}));setSelectedProjectId('');setTitle('');setMarking('');setEditingCalculationId('');setNewProject(emptyProjectDraft());setSavedProjectSaveKey('');
      setProjectSaveStatus('Beräkningen är sparad till projektet '+savedProjectName+'.');
    }catch(error){setProjectSaveStatus('Kunde inte spara beräkningen: '+(error.message||'Okänt fel'));}
    finally{setSavingToProject(false);}
  };
  const createProjectAndSaveCalculation=async event=>{
    event?.preventDefault?.();
    if(!result){setError(calculation.error||'Fyll i uppgifterna innan du skapar projektet.');return;}
    if(!newProject.name.trim()||!newProject.start_date){setError('Ange projektnamn och startdatum för det nya projektet.');return;}
    setCreatingProject(true);setError('');
    let projectId='';
    try{
      projectId=await saveProject({...newProject,name:newProject.name.trim(),companyId:company.id,createdBy:session.user.id});
      const payload={title:title.trim()||selectedTool[1],calculation_type:active,input_values:{...d,marking:marking.trim()},result_values:result,project_id:projectId};
      const response=editingCalculationId
        ? await supabase.from('build_saved_calculations').update(payload).eq('id',editingCalculationId).eq('company_id',company.id).select('*').single()
        : await supabase.from('build_saved_calculations').insert({company_id:company.id,user_id:session.user.id,...payload}).select('*').single();
      const {data:row,error}=response;
      if(error)throw new Error('Projektet skapades, men beräkningen kunde inte sparas: '+error.message);
      setSaved(rows=>rows.filter(item=>item.id!==row.id));
      const savedProjectName=newProject.name.trim();
      setSavedProjects(rows=>[{id:projectId,name:savedProjectName,project_number:newProject.project_number,customer:newProject.customer,start_date:newProject.start_date},...rows]);
      setData(current=>({...current,[active]:initial[active]}));setSelectedProjectId('');setTitle('');setMarking('');setEditingCalculationId('');setNewProject(emptyProjectDraft());setShowCreateProject(false);setSavedProjectSaveKey('');setProjectSaveStatus('Beräkningen är sparad till projektet '+savedProjectName+'.');
    }catch(error){setError(error.message||'Projektet kunde inte skapas.');}
    finally{setCreatingProject(false);}
  };
  const saveFenceCalculation=async({title,input,result,projectId,newProject,editingId})=>{
    let targetProjectId=projectId||'';
    if(!targetProjectId&&newProject?.name?.trim())targetProjectId=await saveProject({...newProject,name:newProject.name.trim(),companyId:company.id,createdBy:session.user.id});
    const payload={title,calculation_type:'fence',input_values:input,result_values:result,project_id:targetProjectId||null};
    const response=editingId
      ? await supabase.from('build_saved_calculations').update(payload).eq('id',editingId).eq('company_id',company.id).select('*').single()
      : await supabase.from('build_saved_calculations').insert({company_id:company.id,user_id:session.user.id,...payload}).select('*').single();
    const {data:row,error}=response;if(error)throw error;
    const entry={id:row.id,title:row.title,tool:row.calculation_type,toolName:input.mode==='cladding'?'Fasad & panel':'Staket',userId:row.user_id||session.user.id,data:row.input_values,result:row.result_values,createdAt:row.created_at,projectId:row.project_id||''};
    if(targetProjectId){setSaved(items=>items.filter(item=>item.id!==row.id));setSavedProjects(await listProjects(company.id));}
    else setSaved(items=>[entry,...items.filter(item=>item.id!==row.id)]);
    setFenceRecordId('');
    return {projectId:targetProjectId,projectName:targetProjectId?(newProject?.name||savedProjects.find(project=>project.id===targetProjectId)?.name||''):'',recordId:row.id};
  };
  const saveTimeEstimateCalculation=async({title,input,result,projectId,newProject,editingId})=>{
    let targetProjectId=projectId||'';
    if(!targetProjectId&&newProject?.name?.trim())targetProjectId=await saveProject({...newProject,name:newProject.name.trim(),companyId:company.id,createdBy:session.user.id});
    const savedInput={...input,projectId:targetProjectId};
    const payload={title:title||'Tidsuppskattning',calculation_type:'time_estimate',input_values:savedInput,result_values:result,project_id:targetProjectId||null};
    const response=editingId
      ? await supabase.from('build_saved_calculations').update(payload).eq('id',editingId).eq('company_id',company.id).select('*').single()
      : await supabase.from('build_saved_calculations').insert({company_id:company.id,user_id:session.user.id,...payload}).select('*').single();
    const {data:row,error}=response;
    if(error)throw error;
    const entry={id:row.id,title:row.title,tool:'time_estimate',toolName:'Tidsuppskattning',userId:row.user_id||session.user.id,data:row.input_values,result:row.result_values,createdAt:row.created_at,projectId:row.project_id||''};
    if(targetProjectId){setSaved(rows=>rows.filter(item=>item.id!==row.id));setSavedProjects(await listProjects(company.id));}
    else setSaved(rows=>[entry,...rows.filter(item=>item.id!==row.id)]);
    setTimeEstimateDraft(null);setTimeEstimateRecordId('');setSelectedProjectId('');
    return {projectId:targetProjectId,projectName:targetProjectId?(savedProjects.find(project=>project.id===targetProjectId)?.name||newProject?.name||''): '',recordId:row.id};
  };
  const setSavedProject=async(id,projectId)=>{const {error}=await supabase.from('build_saved_calculations').update({project_id:projectId||null}).eq('id',id).eq('company_id',company.id);if(error){setError('Projektkopplingen kunde inte sparas: '+error.message);return;}setSaved(rows=>rows.map(item=>item.id===id?{...item,projectId:projectId||''}:item));};
  const saveOpeningsCalculation=async({title,input,result,projectId,editingId})=>{
    const payload={title:title||'Fönster & dörrar',calculation_type:'openings',input_values:input,result_values:result,project_id:projectId||null};
    const response=editingId
      ? await supabase.from('build_saved_calculations').update(payload).eq('id',editingId).eq('company_id',company.id).select('*').single()
      : await supabase.from('build_saved_calculations').insert({company_id:company.id,user_id:session.user.id,...payload}).select('*').single();
    const {data:row,error}=response;if(error)throw error;
    const entry={id:row.id,title:row.title,tool:'openings',toolName:'Fönster & dörrar',userId:row.user_id||session.user.id,data:row.input_values,result:row.result_values,createdAt:row.created_at,projectId:row.project_id||''};
    if(projectId){setSaved(rows=>rows.filter(item=>item.id!==row.id));}
    else setSaved(rows=>[entry,...rows.filter(item=>item.id!==row.id)]);
    setOpeningDraft(null);setOpeningRecordId('');setOpeningProjectId('');
    return {recordId:row.id};
  };
  const openSavedCalculation=s=>{
    setShowSaved(false);setError('');
    if(s.tool==='openings'){setOpeningDraft(s.data?.survey||s.data||null);setOpeningRecordId(s.id);setOpeningProjectId(s.projectId||'');setActive('openings');return;}
    if(s.tool==='time_estimate'){setTimeEstimateDraft(s.data||null);setTimeEstimateRecordId(s.id);setSelectedProjectId(s.projectId||'');setActive('time-estimate');return;}
    if(s.tool==='fence'){setFenceMode(s.data?.mode||'fence');setFenceDraft(s.data||null);setFenceRecordId(s.id);setFenceTitle(s.title||'');setActive('fence');return;}
    changeActiveTool(s.tool);setData(x=>({...x,[s.tool]:s.data}));setTitle(s.title||'');setMarking(s.data?.marking||'');setEditingCalculationId(s.id);setSelectedProjectId(s.projectId||'');
  };
  const removeSaved=async id=>{const {error}=await supabase.from('build_saved_calculations').delete().eq('id',id).eq('company_id',company.id);if(error){setError(error.message);return;}setSaved(x=>x.filter(item=>item.id!==id));};
  const exportCurrentPdf=async()=>{
    if(!result){setError(calculation.error||'Fyll i uppgifterna så att det finns ett beräkningsresultat att exportera.');return;}
    setError('');
    try{await downloadReportPdf({companyId:company.id,companyName:company.name,companyLogoPath:company.logo_path||'',title:selectedTool?.[1]||'ByggKalk-underlag',subtitle:'Inköpslista och beräkningsunderlag från ByggKalk',marking:marking.trim()||d.marking||'',calculationName:title.trim(),purchaseRows:buildPurchaseRows(active,d,result),sections:buildCalculationPresentation(d,result).map(section=>({title:section.title,rows:section.rows})),filename:'byggkalk-'+(selectedTool?.[1]||'underlag')});}
    catch(e){setError('PDF kunde inte skapas: '+(e.message||'Försök igen.'));}
  };
  const savedVisible=saved.filter(item=>!item.projectId&&(savedOwnerFilter==='mine'?item.userId===session.user.id:savedOwnerFilter==='all'?true:item.userId===savedOwnerFilter)&&(item.title+' '+item.toolName).toLowerCase().includes(search.toLowerCase()));
  const memberName=userId=>companyMembers.find(member=>member.user_id===userId)?.full_name||(userId===session.user.id?'Du':'Medarbetare');
  const exportSavedPdf=async()=>{try{await downloadSavedCalculationsPdf({companyId:company.id,companyName:company.name,companyLogoPath:company.logo_path||'',saved:saved.filter(item=>!item.projectId).map(item=>({...item,projectName:savedProjects.find(project=>project.id===item.projectId)?.name||''}))});}catch(e){setError('PDF kunde inte skapas: '+(e.message||'Försök igen.'));}};
  const reset=()=>{setData(x=>({...x,[active]:initial[active]}));setTitle('');setMarking('');setEditingCalculationId('');setSelectedProjectId('');setNewProject(emptyProjectDraft());setProjectSaveStatus('');setError('')};
  const iconFor=name=>({layers:<Layers/>,ruler:<Ruler/>,triangle:<Triangle/>,hammer:<Hammer/>,calculator:<Calculator/>,wallet:<Wallet/>,clipboard:<ClipboardList/>}[name]||<Calculator/>);

  if(activeCompanyInsight) return <CompanyInsightWorkspace company={activeCompanyInsight} onExit={()=>{setActiveCompanyInsight(null);setShowSuperuser(true);}}/>;

  return <div className="app-shell">
    <aside className={`sidebar ${mobileMenu?'open':''}`}>
      <div className="brand"><div className="brand-icon">BK</div><div><b>BYGGKALK</b><small>BYGGFÖRETAGETS VERKTYG</small></div><button className="close-menu" onClick={()=>setMobileMenu(false)}><X/></button></div>
      <div className="company-side">{company.name}</div><button className="nav-item" onClick={()=>setProjectView(v=>!v)}><FolderOpen/><span>{projectView?"Till kalkylator":"Projektarkiv"}</span><ChevronRight className="nav-arrow" size={16}/></button><button className="nav-item" onClick={onSignOut}><LogOut/><span>Logga ut</span></button><div className="side-label">BERÄKNINGAR</div>
      <nav>
        <div className="side-label">MATERIAL &amp; VIRKE</div>
        {tools.filter(t=>['material','wall'].includes(t[0])).map(t=><button key={t[0]} className={active===t[0]?'nav-item active':'nav-item'} onClick={()=>{changeActiveTool(t[0]);setError('');setMobileMenu(false)}}>{iconFor(t[3])}<span>{t[1]}</span><ChevronRight className="nav-arrow" size={16}/></button>)}
        <div className="side-label">ÖVRIGA BERÄKNINGAR</div>
        {tools.filter(t=>!['material','wall','fence'].includes(t[0])).map(t=><button key={t[0]} className={active===t[0]?'nav-item active':'nav-item'} onClick={()=>{changeActiveTool(t[0]);setError('');setMobileMenu(false)}}>{iconFor(t[3])}<span>{t[1]}</span><ChevronRight className="nav-arrow" size={16}/></button>)}
      </nav>
      <div className="sidebar-bottom"><button className="nav-item" onClick={()=>setShowSaved(true)}><Save/><span>Sparade beräkningar</span><span className="count">{saved.filter(item=>!item.projectId).length}</span></button><div className="source-note"><span className="green-dot"/> Företagets arbetsverktyg<br/><small>Beräkningar och materialåtgång</small></div></div>
    </aside>
    {mobileMenu&&<button className="scrim" onClick={()=>setMobileMenu(false)} aria-label="Stäng meny"/>}
    <main className="main">
      <header className="topbar"><button className="home-back" onClick={()=>setActive('home')}>← Startsidan</button><div className="crumb"><b>{selectedTool?.[1]}</b></div><div className="top-actions">
        {isSuperuser&&!memberPreview ? <button className="help-trigger" onClick={()=>setShowFeedback(true)} aria-label="Lämna feedback" title="Lämna feedback"><MessageSquare size={17}/><span>Feedback</span></button> : <div className="superuser-menu-wrap"><button className="outline-btn superuser-menu-trigger" aria-haspopup="menu" aria-expanded={showAccountMenu} onClick={()=>setShowAccountMenu(v=>!v)}><Menu size={15}/>Meny<ChevronDown size={14}/></button>{showAccountMenu&&<div className="superuser-menu account-menu" role="menu">{!memberPreview&&company.role==='admin'&&<button role="menuitem" onClick={()=>{setShowAccountMenu(false);setShowAdmin(true)}}><Settings2 size={15}/>Administrera företaget</button>}<button role="menuitem" onClick={()=>{setShowAccountMenu(false);setShowProfile(true)}}><UserRound size={15}/>Min profil</button><button role="menuitem" onClick={()=>{setShowAccountMenu(false);setShowColleagues(true)}}><Users size={15}/>Kollegor</button><button role="menuitem" onClick={()=>{setShowAccountMenu(false);setShowFeedback(true)}}><MessageSquare size={15}/>Feedback</button><button role="menuitem" onClick={()=>{setShowAccountMenu(false);setShowHelp(true)}}><BookOpen size={15}/>Manual</button><button role="menuitem" onClick={()=>{setShowAccountMenu(false);setActive('interninfo')}}><Bell size={15}/>Interninfo{unreadInterninfoCount>0&&<><span className="account-menu-count">{unreadInterninfoCount}</span><small>{unreadInterninfoCount===1?'1 oläst meddelande':`${unreadInterninfoCount} olästa meddelanden`}</small></>}</button><div className="superuser-menu-divider"/><button role="menuitem" onClick={()=>{setShowAccountMenu(false);onChangePassword()}}><KeyRound size={15}/>Byt lösenord</button><button role="menuitem" onClick={()=>{setShowAccountMenu(false);onSignOut()}}><LogOut size={15}/>Logga ut</button></div>}</div>}
        
        <button className="icon-action" aria-label="Uppdatera" title="Uppdatera" onClick={()=>window.location.reload()}><RefreshCw size={17}/></button>
        {isSuperuser&&!memberPreview ? <div className="superuser-menu-wrap"><button className="outline-btn superuser-menu-trigger" aria-haspopup="menu" aria-expanded={showSuperuserMenu} onClick={()=>setShowSuperuserMenu(v=>!v)}><Shield size={15}/>Superuser<ChevronDown size={14}/></button>{showSuperuserMenu&&<div className="superuser-menu superuser-menu-organized" role="menu"><div className="superuser-menu-label">SYSTEMADMINISTRATION</div><button role="menuitem" onClick={()=>{setShowSuperuserMenu(false);setShowSuperuser(true)}}><Shield size={15}/>Superuserpanel</button><button role="menuitem" onClick={()=>{setShowSuperuserMenu(false);setShowAdmin(true)}}><Settings2 size={15}/>Adminverktyg</button><button role="menuitem" onClick={()=>{setShowSuperuserMenu(false);setMemberPreview(true)}}><Menu size={15}/>Testa medarbetarläge</button><button role="menuitem" onClick={()=>{setShowSuperuserMenu(false);setActive('superuser-interninfo')}}><Bell size={15}/>Interninfo{globalUnreadInterninfoCount>0&&<span className="account-menu-count">{globalUnreadInterninfoCount}</span>}</button><div className="superuser-menu-divider"/><div className="superuser-menu-label">HJÄLP</div><button role="menuitem" onClick={()=>{setShowSuperuserMenu(false);setShowHelp(true)}}><BookOpen size={15}/>Manual</button><div className="superuser-menu-divider"/><div className="superuser-menu-label">MITT KONTO</div><button role="menuitem" onClick={()=>{setShowSuperuserMenu(false);onChangePassword()}}><KeyRound size={15}/>Byt lösenord</button><button role="menuitem" onClick={()=>{setShowSuperuserMenu(false);onSignOut()}}><LogOut size={15}/>Logga ut</button></div>}</div> : <div className="superuser-account-actions">{!memberPreview&&company.role==='admin'&&<button className="outline-btn" onClick={()=>setShowAdmin(true)}>Admin</button>}{company.role==='admin'&&memberPreview&&<button className="outline-btn" onClick={()=>setMemberPreview(false)}>Tillbaka till admin</button>}<button className="icon-action" aria-label="Logga ut" title="Logga ut" onClick={onSignOut}><LogOut size={18}/></button></div>}
        
      </div></header>
      <div className="print-brand"><img src={BYGGKALK_PDF_MARK} alt="ByggKalk"/></div><div className="content">{projectView?<><button className="home-back" onClick={()=>setProjectView(false)}>← Till startsidan</button><ProjectsWorkspace company={company} session={session} onEditOpenings={projectId=>{setOpeningProjectId(projectId);setOpeningDraft(null);setOpeningRecordId('');setProjectView(false);setActive('openings');}} onProjectsChanged={async()=>{const rows=await listProjects(company.id);setSavedProjects(rows||[]);}} onEditCalculation={item=>{if(item.calculation_type==='time_estimate'){setTimeEstimateDraft(item.input_values||null);setTimeEstimateRecordId(item.id);setSelectedProjectId(item.project_id||'');setActive('time-estimate');setProjectView(false);setError('');return;}if(item.calculation_type==='openings'){setOpeningDraft(item.input_values?.survey||null);setOpeningRecordId(item.id);setOpeningProjectId(item.project_id||'');setActive('openings');setProjectView(false);setError('');return;}if(item.calculation_type==='fence'){setFenceMode(item.input_values?.mode||'fence');setFenceDraft(item.input_values||null);setFenceRecordId(item.id);setFenceTitle(item.title||'');setActive('fence');setProjectView(false);setError('');return;}setActive(item.calculation_type);setData(current=>({...current,[item.calculation_type]:item.input_values||{}}));setTitle(item.title||"");setMarking(item.input_values?.marking||'');setEditingCalculationId(item.id);setSelectedProjectId(item.project_id||"");setProjectSaveStatus("");setProjectView(false);setError("");}}/></>:active==='home'?<HomeScreen companyName={company.name} savedCount={saved.filter(item=>!item.projectId).length} onOpen={(id,mode)=>{if(mode)setFenceMode(mode);if(id==='time-estimate'){setTimeEstimateDraft(null);setTimeEstimateRecordId('');}if(id==='openings'){setOpeningDraft(null);setOpeningRecordId('');setOpeningProjectId('');}if(id==='fence'){setFenceDraft(null);setFenceRecordId('');setFenceTitle('');}changeActiveTool(id)}} onProjects={()=>setProjectView(true)} onSaved={()=>setShowSaved(true)} onDiary={()=>{setActive('project-diary');setProjectView(false);}}/>:active==='fence'?<FenceCladdingCalculator initialMode={fenceMode} initialValue={fenceDraft} initialTitle={fenceTitle} editingId={fenceRecordId} companyName={company.name} companyId={company.id} companyLogoPath={company.logo_path||''} projects={savedProjects} onSaveCalculation={saveFenceCalculation}/>:active==='time-estimate'?<TimeEstimateCalculator company={company} session={session} projects={savedProjects} initialValue={timeEstimateDraft} editingId={timeEstimateRecordId} selectedProjectId={selectedProjectId} onSave={saveTimeEstimateCalculation} onBack={()=>{setActive('home');setTimeEstimateDraft(null);setTimeEstimateRecordId('');setSelectedProjectId('');}}/>:active==='project-diary'?<ProjectDiary company={company} session={session} onBack={()=>setActive('home')}/>:active==='superuser-interninfo'?<GlobalInterninfo session={session} onBack={()=>{setActive('home');}}/>:active==='interninfo'?<Interninfo company={effectiveCompany} session={session} onBack={()=>{setActive('home');refreshUnreadInterninfo();}}/>:active==='openings'?<OpeningsSurvey company={company} session={session} initialProjectId={openingProjectId||undefined} initialSurvey={openingDraft} editingId={openingRecordId} onSaveCalculation={saveOpeningsCalculation} projects={savedProjects} onBack={()=>{setProjectView(Boolean(openingProjectId));setOpeningProjectId('');setOpeningDraft(null);setOpeningRecordId('');setActive('home');}}/>:<div className="tool-content">
        <section className="page-heading"><div><div className="eyebrow">BYGGKALK / {selectedTool[1].toUpperCase()}</div><h1>{selectedTool[1]}</h1><p>{selectedTool[2]}</p></div><button className="reset-btn" onClick={reset}><X size={15}/> Rensa fält</button></section>
        <div className="workspace">
          <section className="input-panel"><div className="panel-heading"><div><span className="step">01</span><div><h2>Indata</h2><p>Fyll i uppgifterna för beräkningen</p></div></div><Settings2 size={19}/></div>
            {['material','wall','trall'].includes(active)&&<div className="hint">{materialRulesError||(materialRules.loadedRuleCount?'Databasregler laddade: '+materialRules.loadedRuleCount+'. Övriga materialtabeller är inbyggda i ByggKalk.':'Läser materialregler från databasen…')}</div>}
            {active==='material'&&<>
              <Select label="Materialgrupp" value={d.group} onChange={v=>{const row=tableFor(v,materialRules.materialTables)[0];setData(x=>({...x,material:{...x.material,group:v,item:String(row?.[0]??'')}}))}} options={tableGroups}/>
              <Select label="Dimension / material" value={d.item} onChange={v=>update('material','item',v)} options={tableFor(d.group,materialRules.materialTables).map(r=>[String(r[0]),itemLabel(d.group,r)])}/>
              <div className="field-grid"><Field label="Yta" unit="m²" value={d.area} onChange={v=>update('material','area',v)}/><Field label="Spill" unit="%" value={d.waste} onChange={v=>update('material','waste',v)}/></div>
              {['ohyvlat','hyvlat','spontat','panel','reglarCc'].includes(d.group)&&<Select label="Längd per bräda / regel" value={d.length} onChange={v=>update('material','length',v)} options={STANDARD_STOCK_LENGTHS_M.map(v=>[String(v),`${String(v).replace('.',',')} m`])}/>}
              <div className="hint"><Check size={15}/> Grundberäkningen visas separat från inköpsförslaget med spill. Påslag ändrar inte källvärdet.</div>
            </>}
            {active==='wall'&&<>
              <Select label="Virkesgrupp" value={d.group} onChange={v=>{const first=tableFor(v,materialRules.materialTables)[0];setData(x=>({...x,wall:{...x.wall,group:v,surfaces:x.wall.surfaces.map(row=>({...row,selection:String(first?.[0]??'')}))}}));setError('')}} options={[
                ['reglarCc','Reglar / ströläkt / bärläkt'],['spontat','Spontat virke'],['panel','Panel'],['ohyvlat','Ohyvlat virke'],['hyvlat','Hyvlat virke']
              ]}/>
              {d.surfaces.map((surface,index)=><div className="surface-edit" key={surface.id}>
                <div className="surface-title"><b>{`Vägg ${index+1}`}</b>{d.surfaces.length>1&&<button className="text-button" onClick={()=>removeWallSurface(surface.id)}><Trash2 size={14}/> Ta bort</button>}</div>
                <div className="field-grid"><Field label="Längd" unit="m" value={surface.length} onChange={v=>updateWallSurface(surface.id,'length',v)}/><Field label="Höjd" unit="m" value={surface.height} onChange={v=>updateWallSurface(surface.id,'height',v)}/></div>
                <Select label={d.group==='reglarCc'?'Centrumavstånd':'Täckande bredd / dimension'} value={surface.selection} onChange={v=>updateWallSurface(surface.id,'selection',v)} options={tableFor(d.group,materialRules.materialTables).map(row=>[String(row[0]),d.group==='reglarCc'?`${row[0]} mm c/c`:`${String(row[0]).replace(' mm','')} mm`])}/>
                <label className="check-field"><input type="checkbox" checked={surface.gable} onChange={e=>updateWallSurface(surface.id,'gable',e.target.checked)}/> Gavelspets (halv väggyta)</label>
                {d.group==='reglarCc'&&<div className="surface-edit"><b>Stomdelar för denna vägg</b><label className="check-field"><input type="checkbox" checked={surface.hasSyll!==false} onChange={e=>updateWallSurface(surface.id,'hasSyll',e.target.checked)}/> Syll ({fmt(Number(String(surface.length||'').replace(',','.'))||0)} lpm)</label><label className="check-field"><input type="checkbox" checked={!!surface.hasHammarband} onChange={e=>updateWallSurface(surface.id,'hasHammarband',e.target.checked)}/> Ska väggen ha hammarband? ({fmt(Number(String(surface.length||'').replace(',','.'))||0)} lpm)</label><label className="check-field"><input type="checkbox" checked={!!surface.hasBarlina} onChange={e=>updateWallSurface(surface.id,'hasBarlina',e.target.checked)}/> Ska väggen ha bärlina? ({fmt(Number(String(surface.length||'').replace(',','.'))||0)} lpm)</label></div>}
              </div>)}
              <button className="secondary-btn full add-row-button" onClick={addWallSurface}><Plus size={15}/> Lägg till vägg eller gavel</button>
              {d.group==='reglarCc'&&<div className="surface-edit">
                <div className="surface-title"><b>Övrigt kompletterande virke</b></div>
                {(d.additionalTimber||[]).map((row,index)=><div className="surface-edit" key={row.id}>
                  <div className="surface-title"><b>Komplettering {index+1}</b><button className="text-button" onClick={()=>removeAdditionalTimber(row.id)}><Trash2 size={14}/> Ta bort</button></div>
                  <Field label="Benämning" type="text" value={row.label} onChange={v=>updateAdditionalTimber(row.id,'label',v)} placeholder="Exempel: Syll"/>
                  <div className="field-grid"><Field label="Antal" unit="st" value={row.count} onChange={v=>updateAdditionalTimber(row.id,'count',v)}/><Select label="Längd per styck" value={String(row.lengthM)} onChange={v=>updateAdditionalTimber(row.id,'lengthM',v)} options={STANDARD_STOCK_LENGTHS_M.map(v=>[String(v),`${String(v).replace('.',',')} m`])}/></div>
                </div>)}
                <button className="secondary-btn full add-row-button" onClick={addAdditionalTimber}><Plus size={15}/> Lägg till kompletterande virke</button>
              </div>}
              <div className="field-grid"><Select label="Virkeslängd" value={d.stock} onChange={v=>update('wall','stock',v)} options={STANDARD_STOCK_LENGTHS_M.map(v=>[String(v),`${String(v).replace('.',',')} m`])}/><Field label="Påslag" unit="%" value={d.waste} onChange={v=>update('wall','waste',v)}/></div>
              <div className="hint">Du kan lägga till flera väggar och gavlar. Beräkningen använder rätt åtgångstabell för vald virkesgrupp och följer beräkningens olika avrundningsregler.</div>
            </>}
            {active==='roof'&&<>
              <Select label="Takpannetyp" value={d.type} onChange={v=>update('roof','type',v)} options={Object.keys(ROOF_TYPES).map(x=>[x,x])}/>
              <Select label="Underlag" value={d.mode} onChange={v=>update('roof','mode',v)} options={ [['dimensions','Jag anger takmåtten'],['area','Jag känner takytan']]}/>
              {d.mode==='dimensions'?<div className="field-grid"><Field label="Nocklängd" unit="m" value={d.ridge} onChange={v=>update('roof','ridge',v)}/><Field label="Takfot till nock" unit="m" value={d.slope} onChange={v=>update('roof','slope',v)}/></div>:<Field label="Takets totala yta" unit="m²" value={d.area} onChange={v=>update('roof','area',v)}/>}
              {d.mode==='area'&&<Field label="Nocklängd (för nockpannor)" unit="m" value={d.ridge} onChange={v=>update('roof','ridge',v)}/>}
              <div className="field-grid"><Select label="Ströläkt längd" value={d.strapping} onChange={v=>update('roof','strapping',v)} options={ROOF_STOCK_LENGTHS_M.map(v=>[String(v),`${String(v).replace('.',',')} m`])}/><Select label="Bärläkt längd" value={d.batten} onChange={v=>update('roof','batten',v)} options={ROOF_STOCK_LENGTHS_M.map(v=>[String(v),`${String(v).replace('.',',')} m`])}/></div>
              <Select label="Råspont" value={d.roofingMode||"none"} onChange={v=>update("roof","roofingMode",v)} options={[["none","Inget"],["loose","Endast lös råspont"],["boards","Endast råspontluckor"],["both","Båda"]]}/>
              {(d.roofingMode==="loose"||d.roofingMode==="both")&&<div className="field-grid"><Select label="Mängd lös råspont anges i" value={d.looseRoofingUnit||"percent"} onChange={v=>update('roof','looseRoofingUnit',v)} options={[["percent","Procent av takytan"],["area","m²"]]}/><Field label="Lös råspont" unit={(d.looseRoofingUnit||"percent")==="percent"?"%":"m²"} value={(d.looseRoofingUnit||"percent")==="percent"?(d.looseRoofingPercent??"100"):(d.looseRoofingAreaM2??"0")} onChange={v=>update('roof',(d.looseRoofingUnit||"percent")==="percent"?'looseRoofingPercent':'looseRoofingAreaM2',v)}/></div>}
              {(d.roofingMode==="boards"||d.roofingMode==="both")&&<div className="field-grid"><Select label="Mängd råspontluckor anges i" value={d.roofingBoardsUnit||"percent"} onChange={v=>update('roof','roofingBoardsUnit',v)} options={[["percent","Procent av takytan"],["area","m²"]]}/><Field label="Råspontluckor" unit={(d.roofingBoardsUnit||"percent")==="percent"?"%":"m²"} value={(d.roofingBoardsUnit||"percent")==="percent"?(d.roofingBoardsPercent??"100"):(d.roofingBoardsAreaM2??"0")} onChange={v=>update('roof',(d.roofingBoardsUnit||"percent")==="percent"?'roofingBoardsPercent':'roofingBoardsAreaM2',v)}/></div>}
              {d.roofingMode==="both"&&<div className="helper-text">Varje material kan anges separat i procent av takytan eller i m². Procentsatserna behöver inte tillsammans bli 100 %.</div>}
              <div className="field-grid"><Select label="Lös råspont längd" value={d.loose} onChange={v=>update('roof','loose',v)} options={ROOF_STOCK_LENGTHS_M.map(v=>[String(v),`${String(v).replace('.',',')} m`])}/><Select label="Råspontlucka" value={d.board} onChange={v=>update('roof','board',v)} options={ROOF_STOCK_LENGTHS_M.map(v=>[String(v),`${String(v).replace('.',',')} m`])}/></div>
            </>}
            {active==='trall'&&<>
              <Select label="Tralldimension" value={d.dimension} onChange={v=>update('trall','dimension',v)} options={materialRules.trallScrew.map(s=>[s.dimension,`${s.dimension} mm – c/c ${s.ccMm} mm`])}/>
              
              <div className="field-grid"><Field label="Långsida" unit="m" value={d.long} onChange={v=>update('trall','long',v)}/><Field label="Kortsida" unit="m" value={d.short} onChange={v=>update('trall','short',v)}/></div>
              
              <Field label="Spillpåslag" unit="%" value={d.waste??'10'} onChange={v=>update('trall','waste',v)}/>
              <div className="hint">Brädraderna löper längs långsidan. Skarvar placeras på bjälkar och förskjuts mellan raderna. Spillbitar från 0,80 m återanvänds när de når ett lämpligt upplag. Ändstöd vid ytterkanten förutsätts.</div>
            </>}
            {active==='openings'&&<>
              <Field label="Projektnamn (valfritt)" type="text" value={d.projectName} onChange={v=>update('openings','projectName',v)} placeholder="Exempel: Villan på Ängsvägen"/>
              {d.rows.map((row,index)=><div className="surface-edit" key={row.id}>
                <div className="surface-title"><b>{row.kind==='door'?'Dörr':'Fönster'} {index+1}</b>{d.rows.length>1&&<button className="text-button" onClick={()=>setData(x=>({...x,openings:{...x.openings,rows:x.openings.rows.filter(r=>r.id!==row.id)}}))}><Trash2 size={14}/> Ta bort</button>}</div>
                <Select label="Typ" value={row.kind} onChange={v=>setData(x=>({...x,openings:{...x.openings,rows:x.openings.rows.map(r=>r.id===row.id?{...r,kind:v}:r)}}))} options={ [['window','Fönster'],['door','Dörr']]}/>
                <div className="field-grid"><Field label="Bredd" unit="dm" value={row.width} onChange={v=>setData(x=>({...x,openings:{...x.openings,rows:x.openings.rows.map(r=>r.id===row.id?{...r,width:v}:r)}}))}/><Field label="Höjd" unit="dm" value={row.height} onChange={v=>setData(x=>({...x,openings:{...x.openings,rows:x.openings.rows.map(r=>r.id===row.id?{...r,height:v}:r)}}))}/></div>
                <div className="field-grid"><Field label="Antal" unit="st" value={row.count} onChange={v=>setData(x=>({...x,openings:{...x.openings,rows:x.openings.rows.map(r=>r.id===row.id?{...r,count:v}:r)}}))}/><Select label="Foderbredd" value={row.trimWidth} onChange={v=>setData(x=>({...x,openings:{...x.openings,rows:x.openings.rows.map(r=>r.id===row.id?{...r,trimWidth:v}:r)}}))} options={[[95,'95 mm'],[120,'120 mm']]}/></div>
              </div>)}
              <button className="secondary-btn full add-row-button" onClick={()=>setData(x=>({...x,openings:{...x.openings,rows:[...x.openings.rows,{id:'opening-'+Date.now(),kind:'window',width:'',height:'',count:'1',trimWidth:'95'}]}}))}><Plus size={15}/> Lägg till fönster eller dörr</button>
              <div className="hint">Funktionen är fristående. Projektnamn är frivilligt – du kan spara utan att skapa ett projekt.</div>
            </>}
            {active==='openings'&&<>
              <Field label="Projektnamn (valfritt)" type="text" value={d.projectName} onChange={v=>update('openings','projectName',v)} placeholder="Exempel: Villan på Ängsvägen"/>
              {d.rows.map((row,index)=><div className="surface-edit" key={row.id}>
                <div className="surface-title"><b>{row.kind==='door'?'Dörr':'Fönster'} {index+1}</b>{d.rows.length>1&&<button className="text-button" onClick={()=>setData(x=>({...x,openings:{...x.openings,rows:x.openings.rows.filter(r=>r.id!==row.id)}}))}><Trash2 size={14}/> Ta bort</button>}</div>
                <Select label="Typ" value={row.kind} onChange={v=>setData(x=>({...x,openings:{...x.openings,rows:x.openings.rows.map(r=>r.id===row.id?{...r,kind:v}:r)}}))} options={ [['window','Fönster'],['door','Dörr']]}/>
                <div className="field-grid"><Field label="Bredd" unit="dm" value={row.width} onChange={v=>setData(x=>({...x,openings:{...x.openings,rows:x.openings.rows.map(r=>r.id===row.id?{...r,width:v}:r)}}))}/><Field label="Höjd" unit="dm" value={row.height} onChange={v=>setData(x=>({...x,openings:{...x.openings,rows:x.openings.rows.map(r=>r.id===row.id?{...r,height:v}:r)}}))}/></div>
                <div className="field-grid"><Field label="Antal" unit="st" value={row.count} onChange={v=>setData(x=>({...x,openings:{...x.openings,rows:x.openings.rows.map(r=>r.id===row.id?{...r,count:v}:r)}}))}/><Select label="Foderbredd" value={row.trimWidth} onChange={v=>setData(x=>({...x,openings:{...x.openings,rows:x.openings.rows.map(r=>r.id===row.id?{...r,trimWidth:v}:r)}}))} options={[[95,'95 mm'],[120,'120 mm']]}/></div>
              </div>)}
              <button className="secondary-btn full add-row-button" onClick={()=>setData(x=>({...x,openings:{...x.openings,rows:[...x.openings.rows,{id:'opening-'+Date.now(),kind:'window',width:'',height:'',count:'1',trimWidth:'95'}]}}))}><Plus size={15}/> Lägg till fönster eller dörr</button>
              <div className="hint">Funktionen är fristående. Projektnamn är frivilligt – du kan spara utan att skapa ett projekt.</div>
            </>}
            {active==='trim'&&<>
              {d.rows.map((row,index)=><div className="surface-edit" key={row.id}>
                <div className="surface-title"><b>Fönster/dörr {index+1}</b>{d.rows.length>1&&<button className="text-button" onClick={()=>removeTrimRow(row.id)}><Trash2 size={14}/> Ta bort</button>}</div>
                <Select label="Typ" value={row.kind} onChange={v=>updateTrimRow(row.id,'kind',v)} options={ [['window','Fönstersmyg och foder'],['door','Dörrsmyg och foder']]}/>
                <div className="field-grid"><Field label="Bredd" unit="dm" value={row.width} onChange={v=>updateTrimRow(row.id,'width',v)}/><Field label="Höjd" unit="dm" value={row.height} onChange={v=>updateTrimRow(row.id,'height',v)}/></div>
                <div className="field-grid"><Field label="Antal" unit="st" value={row.count} onChange={v=>updateTrimRow(row.id,'count',v)}/><Select label="Foderbredd" value={row.trimWidth} onChange={v=>updateTrimRow(row.id,'trimWidth',v)} options={[[95,'95 mm'],[120,'120 mm']]}/></div>
              </div>)}
              <button className="secondary-btn full add-row-button" onClick={addTrimRow} disabled={d.rows.length>=25}><Plus size={15}/> Lägg till fönster eller dörr</button>
              <div className="hint">Du kan lägga in upp till 25 olika rader. Påslaget visas per ifylld rad och ett alternativt inköpsförslag räknar tillägget per fönster/dörr.</div>
            </>}
            {active==='cubic'&&<>
              <div className="field-grid"><Field label="Tjocklek" unit="mm" value={d.thickness} onChange={v=>update('cubic','thickness',v)}/><Field label="Bredd" unit="mm" value={d.width} onChange={v=>update('cubic','width',v)}/></div>
              <div className="field-grid"><Field label="Stycklängd" unit="m" value={d.length} onChange={v=>update('cubic','length',v)}/><Field label="Volym" unit="m³" value={d.volume} onChange={v=>update('cubic','volume',v)}/></div>
            </>}
            {active==='percent'&&<>
              <Select label="Beräkning" value={d.mode} onChange={v=>update('percent','mode',v)} options={ [['decrease','Minska med procent'],['increase','Öka med procent']]}/>
              <div className="field-grid"><Field label="Ursprungligt belopp" unit="kr / valfri enhet" value={d.amount} onChange={v=>update('percent','amount',v)}/><Field label="Procent" unit="%" value={d.percent} onChange={v=>update('percent','percent',v)}/></div>
              <div className="hint">Rabatt, påslag och skillnad visas utan att låsa kalkylen till en viss leverantör.</div>
            </>}
            {active==='project'&&<>
              <Field label="Projekt / kund" type="text" value={d.customer} onChange={v=>update('project','customer',v)} placeholder="Namn på projekt eller kund"/>
              {d.suppliers.map((s,si)=><div className="supplier-edit" key={si}><div className="supplier-title"><b>{s.name}</b><button className="text-button" onClick={()=>setData(x=>({...x,project:{...x.project,suppliers:x.project.suppliers.filter((_,i)=>i!==si)}}))}><Trash2 size={14}/></button></div><Field label="Leverantör" value={s.name} onChange={v=>setData(x=>({...x,project:{...x.project,suppliers:x.project.suppliers.map((p,i)=>i===si?{...p,name:v}:p)}}))}/>
                {s.rows.map((r,ri)=><div className="supplier-row" key={ri}><input aria-label="Artikel" placeholder="Artikel" value={r.article} onChange={e=>setData(x=>({...x,project:{...x.project,suppliers:x.project.suppliers.map((p,i)=>i===si?{...p,rows:p.rows.map((q,j)=>j===ri?{...q,article:e.target.value}:q)}:p)}}))}/><input aria-label="Antal" placeholder="Antal" type="number" value={r.quantity} onChange={e=>setData(x=>({...x,project:{...x.project,suppliers:x.project.suppliers.map((p,i)=>i===si?{...p,rows:p.rows.map((q,j)=>j===ri?{...q,quantity:e.target.value}:q)}:p)}}))}/><input aria-label="Á-pris" placeholder="Á-pris" type="number" value={r.price} onChange={e=>setData(x=>({...x,project:{...x.project,suppliers:x.project.suppliers.map((p,i)=>i===si?{...p,rows:p.rows.map((q,j)=>j===ri?{...q,price:e.target.value}:q)}:p)}}))}/><input aria-label="Frakt för artikel" placeholder="Frakt" type="number" value={r.freight||''} onChange={e=>setData(x=>({...x,project:{...x.project,suppliers:x.project.suppliers.map((p,i)=>i===si?{...p,rows:p.rows.map((q,j)=>j===ri?{...q,freight:e.target.value}:q)}:p)}}))}/><button className="icon-small" onClick={()=>setData(x=>({...x,project:{...x.project,suppliers:x.project.suppliers.map((p,i)=>i===si?{...p,rows:p.rows.filter((_,j)=>j!==ri)}:p)}}))}><X size={14}/></button></div>)}
                <button className="text-button add-row" onClick={()=>setData(x=>({...x,project:{...x.project,suppliers:x.project.suppliers.map((p,i)=>i===si?{...p,rows:[...p.rows,{article:'',quantity:'',price:''}]}:p)}}))}><Plus size={14}/> Lägg till artikelrad</button>
              </div>)}
              <button className="secondary-btn full" onClick={()=>setData(x=>({...x,project:{...x.project,suppliers:[...x.project.suppliers,{name:`Leverantör ${x.project.suppliers.length+1}`,rows:[{article:'',quantity:'',price:'',freight:''}]}]}}))}><Plus size={16}/> Lägg till leverantör</button>
            </>}
            {(error||calculation.error)&&<div className="error-box">{error||calculation.error}</div>}
            <div className="panel-actions"><button className="primary-btn" onClick={()=>{if(!result){setError(calculation.error||'Fyll i uppgifterna för att visa resultatet.');return}setError('');document.querySelector('.output-column')?.scrollIntoView({behavior:'smooth',block:'start'});}}><Calculator size={17}/> Visa resultat</button><button className="secondary-btn" onClick={reset}>Återställ</button></div>
          </section>
          <section className="output-column">
            {!result?<div className="empty-result"><div className="empty-icon"><Calculator size={28}/></div><h2>Ditt resultat visas här</h2><p>Fyll i måtten och materialvalen till vänster. Resultatet uppdateras automatiskt.</p><div className="empty-tip"><Check size={15}/> Du kan spara beräkningen eller skriva ut den som PDF.</div></div>:<>
              <div className="result-title"><div><span className="step">02</span><div><h2>Beräkningsresultat</h2><p>{selectedTool[1]} · {new Date().toLocaleDateString('sv-SE')}</p></div></div></div>
              {active==='material'&&<ResultPanel title="Materialåtgång"><div className="metric-grid">
                {result.kind==='boards'&&<><Metric label="Beräknad löpmeter" value={`${fmt(result.excelLpm)} lpm`}/><Metric label="Beräknat antal längder" value={`${fmt(result.excelBoards,0)} st`} sub={`${fmt(result.boardLengthM,2)} m per längd`}/><Metric label="Inköpsförslag med spill" value={`${fmt(result.recommendedBoards,0)} st`} sub={`${fmt(result.recommendedLpm)} lpm totalt`}/></>}
                {result.kind==='linear'&&<><Metric label="Beräknad löpmeter" value={`${fmt(result.excelLpm)} lpm`}/><Metric label="Inköpsförslag med spill" value={`${fmt(result.recommendedLpm)} lpm`}/></>}
                {result.kind==='sheets'&&<><Metric label="Beräknat antal skivor" value={`${fmt(result.excelSheets,0)} st`}/><Metric label="Inköpsförslag med spill" value={`${fmt(result.recommendedSheets,0)} st`}/><Metric label="Täckning per skiva" value={`${fmt(result.coverageM2)} m²`}/></>}
                {result.kind==='count'&&<><Metric label="Beräknad mängd" value={`${fmt(result.excelQuantity)} st`}/><Metric label="Inköpsförslag" value={`${fmt(result.recommendedCount,0)} st`}/></>}
                {result.kind==='weight'&&<><Metric label="Beräknad mängd" value={`${fmt(result.excelKg)} kg`}/><Metric label="Inköpsförslag med spill" value={`${fmt(result.recommendedKg)} kg`}/></>}
                {result.kind==='blocks'&&<><Metric label="Beräknat antal block" value={`${fmt(result.excelBlocks)} st`}/><Metric label="Inköpsförslag" value={`${fmt(result.recommendedBlocks,0)} st`}/><Metric label="Torrbruk" value={`${fmt(result.mortarKg)} kg`}/></>}
                {result.kind==='skalblock'&&<><Metric label="Beräknat antal skalblock" value={`${fmt(result.excelBlocks)} st`}/><Metric label="Inköpsförslag" value={`${fmt(result.recommendedBlocks,0)} st`}/><Metric label="Betong" value={`${fmt(result.concreteLitres)} liter`}/><Metric label="Vertikal armering 12 mm" value={`${fmt(result.verticalRebarLpm)} lpm`}/><Metric label="Horisontell armering 10 mm" value={`${fmt(result.horizontalRebarLpm)} lpm`}/></>}
                {buildDimensionCards(d,result,active).map(([label,value],index)=><Metric key={label+index} label={label} value={value}/>)}
              </div><p className="formula-note">Grundresultatet följer ByggKalks beräkningsregler. Inköpsförslaget är separat och använder {fmt(result.wastePercent,1)} % spill där spill är tillämpligt.</p></ResultPanel>}
              {active==='wall'&&<ResultPanel title="Virkesåtgång"><div className="metric-grid"><Metric label="Total yta" value={`${fmt(result.totalAreaM2)} m²`}/>{result.group==='reglarCc'&&<Metric label="Regelpositioner enligt c/c" value={`${fmt(result.totalStandingStuds,0)} st`} sub="C/C-intervall + en ändregel"/>}<Metric label="Beräknad löpmeter" value={`${fmt(result.totalExcelLpm)} lpm`}/><Metric label="Beräknat antal längder" value={`${fmt(result.totalExcelPieces,1)} st`}/><Metric label="Beräknat antal inklusive påslag" value={`${fmt(result.totalExcelWithWaste,1)} st`}/><Metric label="Rekommenderat inköp" value={`${fmt(result.recommendedPurchaseCount,0)} st`} sub={`${fmt(result.stockLengthM,2)} m per längd`}/>{buildDimensionCards(d,result,active).map(([label,value],index)=><Metric key={label+index} label={label} value={value}/>)}</div><div className="table-wrap"><table><thead><tr><th>Yta</th><th>m²</th>{result.group==='reglarCc'&&<th>Regelpositioner</th>}<th>Åtgång lpm/m²</th><th>Beräknad lpm</th><th>Antal längder</th><th>Med påslag</th></tr></thead><tbody>{result.rows.map(row=><tr key={row.id}><td>{row.label}{row.isGable?' · gavel':''}</td><td>{fmt(row.areaM2)}</td>{result.group==='reglarCc'&&<td><b>{fmt(row.standingStudCount,0)} st</b></td>}<td>{fmt(row.ratePerM2)}</td><td>{fmt(row.excelLpm)}</td><td>{fmt(row.excelPieces,1)}</td><td>{fmt(row.excelWithWaste,1)}</td></tr>)}</tbody></table></div>{result.group==='reglarCc'&&<><div className="hint"><Check size={15}/> Regelpositioner är en separat c/c-beräkning: högst valt c/c-avstånd mellan positionerna samt regel i båda ändar. Detta antal är inte Excels inköpslängder och är inte en komplett stomlista.</div>{result.structureLpm&&<><h3>Syll, hammarband och bärlina – separat mängd</h3><div className="table-wrap"><table><thead><tr><th>Del</th><th>Löpmeter</th><th>Med spill</th><th>Inköp</th></tr></thead><tbody>{result.structureLpm.rows.map(row=><tr key={row.key}><td>{row.label}</td><td>{fmt(row.lpm)} lpm</td><td>{fmt(row.withWasteLpm)} lpm</td><td><b>{fmt(row.purchaseCount,0)} st</b> à {fmt(result.structureLpm.stockLengthM,2)} m</td></tr>)}<tr className="total-row"><th>Totalt inköp</th><th>{fmt(result.structureLpm.totalLpm)} lpm</th><th>–</th><th><b>{fmt(result.structureLpm.totalPurchaseCount,0)} st</b></th></tr></tbody></table></div><p className="formula-note">Inköpsantalet räknas separat för varje stomdel utifrån vald virkeslängd ({fmt(result.structureLpm.stockLengthM,2)} m) och påslag ({fmt(result.structureLpm.wastePercent,1)} %). Kapoptimering mellan olika stomdelar ingår inte.</p></>}{result.additionalTimber?.rows?.length>0&&<><h3>Övrigt kompletterande virke – separat från regelåtgången</h3><div className="table-wrap"><table><thead><tr><th>Material</th><th>Antal</th><th>Längd/st</th><th>Totalt</th></tr></thead><tbody>{result.additionalTimber.rows.map(row=><tr key={row.id}><td>{row.label}</td><td>{fmt(row.count,0)} st</td><td>{fmt(row.lengthM,2)} m</td><td>{fmt(row.totalLpm)} lpm</td></tr>)}</tbody></table></div><p className="formula-note">Kompletteringar: {fmt(result.additionalTimber.totalPieces,0)} stycken · {fmt(result.additionalTimber.totalLpm)} löpmeter. Dessa mängder har angetts manuellt och ingår inte i regelberäkningen ovan.</p></>}</>}<p className="formula-note">Beräkningsregel: {result.sourceRule}. Påslag: {fmt(result.wastePercent,1)} %.</p></ResultPanel>}
              {active==='roof'&&<ResultPanel title="Takmaterial"><div className="metric-grid"><Metric label="Takarea" value={`${fmt(result.areaM2)} m²`}/><Metric label="Takpannor" value={`${fmt(result.tileCount,0)} st`}/><Metric label="Beräknade pallar" value={`${fmt(result.excelPalletsRounded1,1)} st`}/><Metric label="Hela pallar att köpa" value={`${fmt(result.purchasePallets,0)} st`}/>{result.ridgeCount!==null&&<Metric label="Nockpannor" value={`${fmt(result.ridgeCount,0)} st`}/>}</div><div className="materials-list"><div><span>Ströläkt</span><b>{fmt(result.strapping.totalLpm)} lpm · {result.strapping.pieces} st</b></div><div><span>Bärläkt</span><b>{fmt(result.batten.totalLpm)} lpm · {result.batten.pieces} st</b></div>{result.roofingMode!=='boards'&&<div><span>Lös råspont · {fmt(result.looseRoofing.areaM2)} m² ({result.looseRoofing.unit==='percent'?fmt(result.looseRoofing.amount,0)+' %':'angivet i m²'})</span><b>{fmt(result.looseRoofing.totalLpm)} lpm · {result.looseRoofing.pieces} st</b></div>}{result.roofingMode!=='loose'&&<div><span>Råspontluckor {fmt(result.roofingBoards.pieceLengthM)} m · {fmt(result.roofingBoards.areaM2)} m² ({result.roofingBoards.unit==='percent'?fmt(result.roofingBoards.amount,0)+' %':'angivet i m²'})</span><b>{result.roofingBoards.pieces} st</b></div>}</div></ResultPanel>}
              {active==='trall'&&<ResultPanel title="Trall och bjälklag"><div className="metric-grid"><Metric label="Beräknad area" value={`${fmt(result.areaFromDimensionsM2)} m²`}/><Metric label="Antal brädrader" value={`${fmt(result.rowCount,0)} st`}/><Metric label={`Bjälkar (c/c ${result.ccMm} mm)`} value={`${result.joists} st`}/><Metric label="Återanvända spillbitar" value={`${result.reusedPieces} st`}/><Metric label="Inköp inklusive spill" value={`${result.totalPurchaseCount} st`}/><Metric label="Trallskruv" value={`${fmt(result.recommendedScrews,0)} st`}/>{buildDimensionCards(d,result,active).map(([label,value],index)=><Metric key={label+index} label={label} value={value}/>)}</div>{result.areaMismatch&&<div className="warning-box">Angiven area ({fmt(result.areaM2)} m²) skiljer sig från måtten ({fmt(result.areaFromDimensionsM2)} m²). Skruvberäkningen använder angiven area; trallplanen utgår från måtten.</div>}<h3>Välj standardlängd</h3><p className="formula-note">ByggKalk markerar automatiskt bästa valet. Du kan välja en annan längd genom att bocka i rutan.</p><div className="table-wrap"><table><thead><tr><th>Välj standardlängd</th><th>Inköp</th><th>Spill</th><th>Spill %</th></tr></thead><tbody>{result.alternatives.map(option=><tr key={option.boardLengthM} className={[`trall-best-row ${option.boardLengthM===result.bestStockLengthM?'is-best':''}`,option.boardLengthM===result.selectedStockLengthM?'trall-selected-row':''].filter(Boolean).join(' ')}><td><label className="trall-stock-choice"><input type="radio" name="trall-standard-length" value={option.boardLengthM} checked={option.boardLengthM===result.selectedStockLengthM} disabled={!option.result} onChange={()=>setData(current=>({...current,trall:{...current.trall,boardLength:String(option.boardLengthM)}}))} aria-label={`Välj ${fmt(option.boardLengthM,1)} meter standardlängd`}/><b>{fmt(option.boardLengthM,1)} m</b>{option.boardLengthM===result.bestStockLengthM&&<span className="trall-best-pill">Bästa val</span>}{option.boardLengthM===result.selectedStockLengthM&&option.boardLengthM!==result.bestStockLengthM&&<span className="trall-selected-pill">Valt</span>}</label></td>{option.result?<><td>{option.result.totalPurchaseCount} st</td><td>{fmt(option.wasteLpm,2)} m</td><td>{fmt(option.wastePercentOfPurchase,1)} %</td></>:<><td>–</td><td>–</td><td>Kan inte användas</td></>}</tr>)}</tbody></table></div><p className="formula-note">ByggKalk jämför alla standardlängder och rekommenderar alternativet med minst spill. Du kan själv välja en annan längd ovan.</p><p className="formula-note">Skarvar placeras på bjälkarnas centrumlinje och förskjuts mellan intilliggande rader. Spillbitar från 0,80 m återanvänds när de passar.</p></ResultPanel>}
              {active==='openings'&&<ResultPanel title={d.projectName?'Fönster & dörrar – '+d.projectName:'Fönster & dörrar'}><div className="metric-grid"><Metric label="Antal enheter" value={fmt(result.rows.reduce((n,row)=>n+Number(row.count||0),0),0)}/><Metric label="Total smyg" value={fmt(result.revealLpm)+' lpm'}/><Metric label="Beräknat foder" value={fmt(result.excelTrimLpm)+' lpm'}/>{buildDimensionCards(d,result,active).map(([label,value],index)=><Metric key={label+index} label={label} value={value}/>)}</div><div className="table-wrap"><table><thead><tr><th>Typ</th><th>Mått</th><th>Antal</th><th>Smyg</th><th>Foder</th></tr></thead><tbody>{result.rows.map(row=><tr key={row.id}><td>{row.kind==='door'?'Dörr':'Fönster'}</td><td>{fmt(row.widthDm,1)} × {fmt(row.heightDm,1)} dm</td><td>{fmt(row.count,0)}</td><td>{fmt(row.revealLpm)} lpm</td><td>{fmt(row.excelTrimLpm)} lpm</td></tr>)}</tbody></table></div></ResultPanel>}
              {active==='trim'&&<ResultPanel title="Smyg och foder"><div className="metric-grid"><Metric label="Total smyg" value={`${fmt(result.revealLpm)} lpm`}/><Metric label="Beräknat foder" value={`${fmt(result.excelTrimLpm)} lpm`}/><Metric label="Foder – tillägg per enhet" value={`${fmt(result.recommendedTrimLpm)} lpm`}/>{buildDimensionCards(d,result,active).map(([label,value],index)=><Metric key={label+index} label={label} value={value}/>)}</div><div className="table-wrap"><table><thead><tr><th>Rad</th><th>Typ</th><th>Foderdimension</th><th>Antal</th><th>Smyg</th><th>Beräknat foder</th><th>Foder per enhet</th></tr></thead><tbody>{result.rows.map(row=><tr key={row.id}><td>{row.label}</td><td>{row.kind==='door'?'Dörr':'Fönster'}</td><td><b>{fmt(row.trimWidthMm,0)} mm</b></td><td>{fmt(row.count,0)} st</td><td>{fmt(row.revealLpm)} m</td><td>{fmt(row.excelTrimLpm)} m</td><td>{fmt(row.recommendedTrimLpm)} m</td></tr>)}</tbody></table></div><div className="warning-box">Grundberäkningen lägger till foderpåslaget en gång per ifylld rad. Det alternativa inköpsförslaget multiplicerar påslaget med antal fönster eller dörrar.</div></ResultPanel>}
              {active==='cubic'&&<ResultPanel title="Volymomvandling"><div className="metric-grid"><Metric label="Löpmeter per m³" value={`${fmt(result.lpmPerM3)} m`}/><Metric label="Antal stycken per m³" value={`${fmt(result.piecesPerM3)} st`}/><Metric label="Total löpmeter" value={`${fmt(result.totalLpm)} m`}/><Metric label="Totalt antal stycken" value={`${fmt(result.totalPieces)} st`}/></div></ResultPanel>}
              {active==='percent'&&<ResultPanel title="Pris / belopp"><div className="metric-grid"><Metric label="Ursprungligt" value={money(result.amount)}/><Metric label="Skillnad" value={money(result.difference)}/><Metric label="Slutresultat" value={money(result.finalAmount)}/></div></ResultPanel>}
              {active==='project'&&<ResultPanel title="Leverantörsjämförelse"><div className="supplier-results">{[...result].sort((a,b)=>a.total-b.total).map((s,i)=><div className={`supplier-result ${s.isLowest?'best':''}`} key={s.name+i}><div><b>{s.name}</b>{s.isLowest&&<span className="best-pill">Lägst totalpris</span>}</div><div className="supplier-total">{money(s.total)}</div><small>Material {money(s.materialTotal)} · Frakt {money(s.freight)}</small>{s.differenceFromLowest>0&&<small>{money(s.differenceFromLowest)} över billigaste</small>}</div>)}</div></ResultPanel>}
              
              {editingCalculationId&&<div className="editing-calculation-banner"><span>Du redigerar en sparad beräkning. Ändra måtten och spara för att uppdatera projektet.</span><button type="button" onClick={()=>{setEditingCalculationId("");setTitle("");}}>Avbryt redigering</button></div>}
              <SaveDestinationPanel
                name={title} onNameChange={setTitle} marking={marking} onMarkingChange={setMarking} projects={savedProjects}
                projectId={selectedProjectId} onProjectChange={value=>{setSelectedProjectId(value);setProjectSaveStatus('');}}
                newProject={newProject} onNewProjectChange={setNewProject}
                onSaveCalculation={saveCurrent} onSaveToProject={saveCurrentToProject}
                onCreateProject={createProjectAndSaveCalculation} onShowPdf={exportCurrentPdf}
                busy={savingToProject||creatingProject} canSave={Boolean(result)}
                status={projectSaveStatus} error={error}
              /><div className="print-only print-meta"><b>Byggkalkyl</b><span>{selectedTool[1]} · {new Date().toLocaleDateString('sv-SE')}</span></div>
            </>}
          </section>
        </div>
        <footer className="foot"><span>Byggkalk · Beräkningsverktyg</span><span>Beräkningskälla: Hjälpmedel för uträkningar.xlsm</span></footer>
      </div>}
      </div>
    </main>

    {showSaved&&<div className="modal-backdrop" onClick={()=>setShowSaved(false)}><section className="saved-modal" onClick={e=>e.stopPropagation()}><div className="modal-head"><div><span className="eyebrow">FÖRETAGETS ARKIV</span><h2>Sparade beräkningar</h2></div><button className="icon-button" onClick={()=>setShowSaved(false)}><X/></button></div><div className="modal-tools"><div className="search-box"><Search size={16}/><input placeholder="Sök sparad beräkning" value={search} onChange={e=>setSearch(e.target.value)}/></div><select aria-label="Visa beräkningar från" value={savedOwnerFilter} onChange={e=>setSavedOwnerFilter(e.target.value)}><option value="mine">Mina beräkningar</option><option value="all">Hela företaget</option>{companyMembers.filter(member=>member.user_id!==session.user.id).map(member=><option key={member.user_id} value={member.user_id}>{member.full_name||"Medarbetare"}</option>)}</select><button className="secondary-btn" onClick={exportSavedPdf} disabled={saved.length===0}><Printer size={15}/> PDF</button></div>{savedVisible.length===0?<div className="empty-saved">Inga sparade beräkningar för det här urvalet.</div>:<div className="saved-list">{savedVisible.map(s=><div className="saved-item" key={s.id}><div className="saved-item-main"><button className="saved-open" onClick={()=>openSavedCalculation(s)}><b>{s.title}</b><small>{s.toolName} · {new Date(s.createdAt).toLocaleDateString('sv-SE')} · Skapad av {memberName(s.userId)}</small></button><small className="saved-item-destination">Fristående · Sparade beräkningar</small></div><button className="icon-small danger" onClick={()=>removeSaved(s.id)} title="Ta bort"><Trash2 size={16}/></button></div>)}</div>}<p className="modal-footnote">Sparade beräkningar lagras i företagets gemensamma arbetsyta och kan nås av behöriga medlemmar på flera enheter.</p></section></div>}
  {showHelp&&<HelpPanel isAdmin={['owner','admin'].includes(company.role)} onClose={()=>setShowHelp(false)}/>}
  {showFeedback&&<FeedbackPanel company={company} session={session} onClose={()=>setShowFeedback(false)}/>}
  {members&&!memberPreview&&<CompanyMembersPanel company={company} onClose={()=>setMembers(false)}/>}
  {showProfile&&<ProfilePanel company={company} onClose={()=>setShowProfile(false)}/>}
  {showColleagues&&<CompanyColleaguesPanel company={company} onClose={()=>setShowColleagues(false)}/>}
  {showSuperuser&&isSuperuser&&!memberPreview&&<SuperuserPanel onClose={()=>setShowSuperuser(false)} onEnterCompany={selectedCompany=>{setActiveCompanyInsight(selectedCompany);setShowSuperuser(false);}}/>}
  {showAdmin&&!memberPreview&&<AdminMenu userId={session.user.id} company={company} onClose={()=>setShowAdmin(false)} onOpenMembers={()=>{setShowAdmin(false);setMembers(true)}}/>}
  </div>
}

createRoot(document.getElementById('root')).render(<AuthGate>{props=><App {...props}/>}</AuthGate>);