import React,{useEffect,useState} from 'react';
import {ArrowLeft,FolderPlus,Users,Trash2} from 'lucide-react';
import ProjectCreationFields,{emptyProjectDraft} from './ProjectCreationFields.jsx';
import {saveProject,addProjectMember} from './projectStore.js';
import {supabase} from './supabase.js';
import './projects.css';

export default function CreateProjectWorkspace({company,session,onBack,onCreated}){
  const [draft,setDraft]=useState(emptyProjectDraft());
  const [members,setMembers]=useState([]);
  const [membersLoading,setMembersLoading]=useState(true);
  const [loggedInUserId,setLoggedInUserId]=useState(session?.user?.id||'');
  const [selectedMembers,setSelectedMembers]=useState([]);
  const [memberToAdd,setMemberToAdd]=useState('');
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  useEffect(()=>{
    let active=true;
    const loadMembers=async()=>{
      setMembersLoading(true);setError('');
      const {data:authData}=await supabase.auth.getUser();
      const currentUser=authData?.user||session?.user;
      if(currentUser?.id)setLoggedInUserId(currentUser.id);
      const {data,error}=await supabase.functions.invoke('company-list-members',{body:{companyId:company.id}});
      if(!active)return;
      if(!error&&!data?.error&&Array.isArray(data?.members)){
        const rows=data.members.map(member=>{
          const ownAccount=member.user_id===currentUser?.id;
          const metadata=currentUser?.user_metadata||{};
          const metadataName=typeof metadata.full_name==='string'?metadata.full_name.trim():
            [metadata.first_name,metadata.last_name].filter(value=>typeof value==='string'&&value.trim()).join(' ').trim();
          const storedMemberName=member.full_name?.trim()||'';
          const displayName=member.display_name?.trim()||'';
          const ownName=storedMemberName||(displayName&&displayName!==currentUser?.email?displayName:'')||metadataName;
          const name=ownAccount?(ownName||currentUser?.email||'Inloggad användare'):
            (storedMemberName||displayName||member.email?.trim()||'Användare');
          return {user_id:member.user_id,full_name:name};
        });
        setMembers(rows.filter((member,index)=>member.user_id&&rows.findIndex(row=>row.user_id===member.user_id)===index));
        setMembersLoading(false);
        return;
      }
      const {data:rows,error:rowsError}=await supabase.from('company_members')
        .select('user_id,full_name,created_at').eq('company_id',company.id).order('created_at',{ascending:true});
      if(!active)return;
      if(rowsError){
        setMembers([]);
        setError('Företagets medarbetare kunde inte hämtas: '+rowsError.message);
      }else{
        const metadata=currentUser?.user_metadata||{};
        const metadataName=typeof metadata.full_name==='string'?metadata.full_name.trim():
          [metadata.first_name,metadata.last_name].filter(value=>typeof value==='string'&&value.trim()).join(' ').trim();
        setMembers((rows||[]).map(member=>({
          user_id:member.user_id,
          full_name:member.user_id===currentUser?.id?(member.full_name?.trim()||metadataName||currentUser?.email||'Inloggad användare'):(member.full_name?.trim()||'Medarbetare')
        })).filter((member,index,list)=>member.user_id&&list.findIndex(row=>row.user_id===member.user_id)===index));
      }
      setMembersLoading(false);
    };
    loadMembers();
    return()=>{active=false;};
  },[company.id,session?.user?.id]);
  const addSelectedMember=()=>{if(!memberToAdd)return;setSelectedMembers(current=>current.includes(memberToAdd)?current:[...current,memberToAdd]);setMemberToAdd('');};
  const removeSelectedMember=userId=>setSelectedMembers(current=>current.filter(id=>id!==userId));
  const currentMember=members.find(member=>member.user_id===loggedInUserId);
  const create=async event=>{
    event.preventDefault();
    if(!draft.name.trim()||!draft.start_date){setError('Ange projektnamn och startdatum.');return;}
    setBusy(true);setError('');
    try{
      const projectId=await saveProject({...draft,name:draft.name.trim(),companyId:company.id,createdBy:session.user.id});
      for(const userId of selectedMembers.filter(id=>id!==loggedInUserId)){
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
        <h3><Users size={17}/> Projektmedlemmar</h3>
        <div className="create-project-member-manager">
          {membersLoading?<p>Hämtar företagets medarbetare…</p>:<>
            <div className="create-project-member-rows">
              {currentMember&&<div className="create-project-member-row"><span>{currentMember.full_name||'Du'}</span><small>Du är redan med i projektet</small></div>}
              {selectedMembers.map(userId=>{const member=members.find(item=>item.user_id===userId);return member?<div className="create-project-member-row" key={userId}><span>{member.full_name||'Medarbetare'}</span><button type="button" className="icon-button" disabled={busy} aria-label={'Ta bort '+member.full_name} onClick={()=>removeSelectedMember(userId)}><Trash2 size={16}/></button></div>:null;})}
            </div>
            <div className="create-project-member-add">
              <select value={memberToAdd} onChange={event=>setMemberToAdd(event.target.value)} disabled={busy}>
                <option value="">Välj person</option>
                {members.filter(member=>member.user_id!==loggedInUserId&&!selectedMembers.includes(member.user_id)).map(member=><option key={member.user_id} value={member.user_id}>{member.full_name||'Medarbetare'}</option>)}
              </select>
              <button type="button" className="secondary-btn" disabled={busy||!memberToAdd} onClick={addSelectedMember}>Lägg till</button>
            </div>
            {!members.some(member=>member.user_id!==loggedInUserId)&&<p>Inga ytterligare medarbetare finns tillgängliga.</p>}
          </>}
        </div>
      </section>
      {error&&<p className="create-project-error" role="alert">{error}</p>}
      <div className="create-project-actions"><button type="button" className="secondary-btn" onClick={onBack} disabled={busy}>Avbryt</button><button type="submit" className="primary-btn" disabled={busy||!draft.name.trim()||!draft.start_date}><FolderPlus size={16}/>{busy?'Skapar projekt…':'Skapa projekt'}</button></div>
    </form>
  </div>;
}
