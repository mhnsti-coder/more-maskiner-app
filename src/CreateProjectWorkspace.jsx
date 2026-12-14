import React,{useEffect,useState} from 'react';
import {ArrowLeft,FolderPlus,Users} from 'lucide-react';
import ProjectCreationFields,{emptyProjectDraft} from './ProjectCreationFields.jsx';
import {saveProject,addProjectMember} from './projectStore.js';
import {supabase} from './supabase.js';
import './projects.css';

export default function CreateProjectWorkspace({company,session,onBack,onCreated}){
  const [draft,setDraft]=useState(emptyProjectDraft());
  const [members,setMembers]=useState([]);
  const [selectedMembers,setSelectedMembers]=useState([]);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  useEffect(()=>{
    let active=true;
    const loadMembers=async()=>{
      const {data,error}=await supabase.functions.invoke('company-list-members',{body:{companyId:company.id}});
      if(!active)return;
      if(!error&&!data?.error){
        setMembers((data?.members||[]).map(member=>({user_id:member.user_id,full_name:member.display_name?.trim()||member.full_name?.trim()||member.email?.trim()||'Användare'})));
        return;
      }
      const {data:rows,error:rowsError}=await supabase.from('company_members').select('user_id,full_name').eq('company_id',company.id);
      if(active&&!rowsError)setMembers(rows||[]);
      if(active&&rowsError)setError('Företagets medarbetare kunde inte hämtas: '+rowsError.message);
    };
    loadMembers();
    return()=>{active=false;};
  },[company.id]);
  const toggleMember=userId=>setSelectedMembers(current=>current.includes(userId)?current.filter(id=>id!==userId):[...current,userId]);
  const create=async event=>{
    event.preventDefault();
    if(!draft.name.trim()||!draft.start_date){setError('Ange projektnamn och startdatum.');return;}
    setBusy(true);setError('');
    try{
      const projectId=await saveProject({...draft,name:draft.name.trim(),companyId:company.id,createdBy:session.user.id});
      for(const userId of selectedMembers.filter(id=>id!==session.user.id)){
        await addProjectMember({projectId,companyId:company.id,userId,addedBy:session.user.id});
      }
      await onCreated?.(projectId);
    }catch(saveError){setError(saveError?.message||'Projektet kunde inte skapas.');}
    finally{setBusy(false);}
  };
  return <div className="create-project-workspace">
    <button type="button" className="home-back" onClick={onBack}><ArrowLeft size={16}/> Till startsidan</button>
    <header className="page-heading"><div><div className="eyebrow">BYGGKALK / PROJEKT</div><h1>Skapa Projekt</h1><p>Registrera projektets grunduppgifter och välj vilka medarbetare som ska arbeta i projektet.</p></div></header>
    <form className="create-project-panel" onSubmit={create}>
      <ProjectCreationFields value={draft} onChange={setDraft} disabled={busy}/>
      <section className="create-project-members">
        <h3><Users size={17}/> Medarbetare</h3>
        <p>Du läggs till automatiskt som projektmedlem. Välj övriga medarbetare som ska tilldelas projektet.</p>
        {members.filter(member=>member.user_id!==session.user.id).length?
          <div className="create-project-member-list">{members.filter(member=>member.user_id!==session.user.id).map(member=><label className="create-project-member" key={member.user_id}><input type="checkbox" checked={selectedMembers.includes(member.user_id)} onChange={()=>toggleMember(member.user_id)} disabled={busy}/><span>{member.full_name||'Medarbetare'}</span></label>)}</div>
          :<p>Inga ytterligare medarbetare finns tillgängliga.</p>}
      </section>
      {error&&<p className="create-project-error" role="alert">{error}</p>}
      <div className="create-project-actions"><button type="button" className="secondary-btn" onClick={onBack} disabled={busy}>Avbryt</button><button type="submit" className="primary-btn" disabled={busy||!draft.name.trim()||!draft.start_date}><FolderPlus size={16}/>{busy?'Skapar projekt…':'Skapa projekt'}</button></div>
    </form>
  </div>;
}
