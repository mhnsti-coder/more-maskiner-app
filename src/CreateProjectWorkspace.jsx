import React,{useEffect,useState} from 'react';
import {Check,Users,ArrowLeft} from 'lucide-react';
import {supabase} from './supabase.js';
import {saveProject,addProjectMember} from './projectStore.js';
import ProjectCreationFields,{emptyProjectDraft} from './ProjectCreationFields.jsx';
import {isGlobalSuperuserUser} from './superuserDisplay.js';
import './projects.css';

export default function CreateProjectWorkspace({company,session,onBack,onCreated}){
  const [draft,setDraft]=useState(emptyProjectDraft);
  const [companyMembers,setCompanyMembers]=useState([]);
  const [selectedMembers,setSelectedMembers]=useState([]);
  const [loadingMembers,setLoadingMembers]=useState(true);
  const [saving,setSaving]=useState(false);
  const [error,setError]=useState('');
  const [createdProjectId,setCreatedProjectId]=useState('');

  useEffect(()=>{
    let active=true;
    (async()=>{
      setLoadingMembers(true);
      try{
        const {data,error}=await supabase.functions.invoke('company-list-members',{body:{companyId:company.id}});
        let members=[];
        if(!error&&!data?.error){
          members=(data?.members||[]).filter(member=>!isGlobalSuperuserUser(member.user_id)).map(member=>({
            user_id:member.user_id,
            full_name:member.display_name?.trim()||member.full_name?.trim()||member.email?.trim()||'Användare'
          }));
        }else{
          const fallback=await supabase.from('company_members').select('user_id,full_name').eq('company_id',company.id);
          if(fallback.error)throw fallback.error;
          members=(fallback.data||[]).filter(member=>!isGlobalSuperuserUser(member.user_id));
        }
        if(active){
          setCompanyMembers(members);
          setSelectedMembers(current=>current.filter(id=>members.some(member=>member.user_id===id)));
        }
      }catch(e){
        if(active)setError('Kunde inte hämta företagets medarbetare: '+(e.message||'Försök igen.'));
      }finally{if(active)setLoadingMembers(false);}
    })();
    return()=>{active=false;};
  },[company.id]);

  const toggleMember=userId=>setSelectedMembers(current=>current.includes(userId)?current.filter(id=>id!==userId):[...current,userId]);
  const submit=async event=>{
    event.preventDefault();
    if(saving)return;
    setSaving(true);setError('');
    try{
      let projectId=createdProjectId;
      if(!projectId){
        projectId=await saveProject({...draft,companyId:company.id,createdBy:session.user.id});
        setCreatedProjectId(projectId);
      }
      const membersToAdd=[...new Set([session.user.id,...selectedMembers])];
      for(const userId of membersToAdd){
        await addProjectMember({projectId,companyId:company.id,userId,addedBy:session.user.id});
      }
      await onCreated?.(projectId);
    }catch(e){
      setError((createdProjectId?'Projektet finns, men medlemskopplingen kunde inte slutföras. Tryck på knappen igen för att försöka igen. ':'Kunde inte skapa projektet: ')+(e.message||'Försök igen.'));
    }finally{setSaving(false);}
  };

  return <section className="create-project-workspace">
    <button type="button" className="home-back" onClick={onBack}><ArrowLeft size={16}/> Till startsidan</button>
    <h1>Skapa Projekt</h1>
    <p>Registrera projektuppgifter och välj vilka medarbetare som ska utföra jobbet.</p>
    <form className="create-project-panel" onSubmit={submit}>
      <ProjectCreationFields value={draft} onChange={setDraft} disabled={saving||Boolean(createdProjectId)}/>
      <section className="create-project-members">
        <h3><Users size={18}/> Medarbetare i projektet</h3>
        <p>Välj de personer som ska arbeta med projektet. Du kan välja dig själv och andra medarbetare. Endast valda personer kopplas till projektet.</p>
        {loadingMembers?<p>Hämtar medarbetare…</p>:companyMembers.length?
          <div className="create-project-member-list">
            {companyMembers.map(member=><label className="create-project-member" key={member.user_id}>
              <input type="checkbox" checked={selectedMembers.includes(member.user_id)} disabled={saving||Boolean(createdProjectId)} onChange={()=>toggleMember(member.user_id)}/>
              <span>{member.full_name}{member.user_id===session.user.id?' (du)':''}</span>
            </label>)}
          </div>:<p>Inga medarbetare hittades i företaget.</p>}
      </section>
      {error&&<p className="create-project-error" role="alert">{error}</p>}
      <div className="create-project-actions">
        <button type="submit" className="primary-btn" disabled={saving||loadingMembers||!draft.name.trim()||!draft.start_date||!companyMembers.length}>
          <Check size={16}/>{saving?'Sparar…':createdProjectId?'Försök spara medarbetare igen':'Skapa projekt'}
        </button>
        <button type="button" className="secondary-btn" disabled={saving} onClick={onBack}>Avbryt</button>
      </div>
    </form>
  </section>;
}
