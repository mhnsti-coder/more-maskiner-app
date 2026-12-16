import React,{useEffect,useState} from 'react';
import {Phone,Users,X} from 'lucide-react';
import {supabase} from './supabase.js';
import {isGlobalSuperuserUser} from './superuserDisplay.js';

const roleLabel=role=>({owner:'Ägare',admin:'Administratör',member:'Medarbetare'}[role]||'Medarbetare');

export default function CompanyColleaguesPanel({company,onClose}){
 const [members,setMembers]=useState([]);
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState('');
 useEffect(()=>{
  let active=true;
  const load=async()=>{
   setLoading(true);setError('');
   const {data,error}=await supabase.functions.invoke('company-list-members',{body:{companyId:company.id}});
   if(!active)return;
   if(error||data?.error){
    setError(data?.error||error?.message||'Kollegorna kunde inte hämtas.');
    setMembers([]);
   }else{
    setMembers((data?.members||[]).filter(member=>!isGlobalSuperuserUser(member.user_id)).map(member=>({
     id:member.user_id,
     name:member.display_name?.trim()||member.full_name?.trim()||member.email?.trim()||'Användare',
     role:member.role,
     phone:typeof member.phone==='string'?member.phone.trim():''
    })).sort((a,b)=>a.name.localeCompare(b.name,'sv')));
   }
   setLoading(false);
  };
  load();
  return()=>{active=false;};
 },[company.id]);
 return <div className="modal-backdrop" onClick={onClose}>
  <section className="members-modal colleagues-modal" onClick={event=>event.stopPropagation()}>
   <header className="modal-head"><div><span className="eyebrow">FÖRETAG</span><h2><Users size={20}/> Kollegor</h2><p>{company.name}</p></div><button className="icon-button" onClick={onClose} aria-label="Stäng"><X/></button></header>
   <section className="members-list">
    {loading?<p className="muted">Hämtar kollegor…</p>:error?<p className="auth-error">{error}</p>:members.length===0?<p className="muted">Det finns inga kollegor kopplade till företaget ännu.</p>:members.map(member=><article className="member-row colleague-row" key={member.id}>
     <span className="member-avatar">{member.name.slice(0,1).toUpperCase()}</span>
     <div className="member-row-info"><b>{member.name}</b><small>{roleLabel(member.role)}</small>{member.phone?<a className="colleague-phone" href={'tel:'+member.phone}><Phone size={14}/>{member.phone}</a>:<small>Inget telefonnummer registrerat</small>}</div>
    </article>)}
   </section>
   <p className="members-note">Här visas endast användare som är kopplade till {company.name}.</p>
  </section>
 </div>;
}
