import React,{useState} from 'react';
import {MessageSquare,Send,X,CheckCircle2} from 'lucide-react';
import {supabase} from './supabase.js';

export default function FeedbackPanel({company,session,onClose}){
 const [message,setMessage]=useState('');
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 const [sent,setSent]=useState(false);
 const submit=async event=>{
  event.preventDefault();
  const clean=message.trim();
  if(!clean)return;
  setBusy(true);setError('');
  const {error:insertError}=await supabase.from('app_feedback').insert({
   company_id:company.id,user_id:session.user.id,message:clean
  });
  setBusy(false);
  if(insertError){setError('Feedbacken kunde inte skickas. Försök igen.');return;}
  setSent(true);
 };
 return <div className="modal-backdrop" onClick={onClose}>
  <section className="feedback-modal" role="dialog" aria-modal="true" aria-labelledby="feedback-title" onClick={event=>event.stopPropagation()}>
   <header className="modal-head"><div><span className="eyebrow">BYGGKALK</span><h2 id="feedback-title"><MessageSquare size={19}/> Lämna feedback</h2></div><button className="icon-button" onClick={onClose} aria-label="Stäng"><X/></button></header>
   {sent?<div role="status"><CheckCircle2 size={28}/><h3>Tack för din feedback!</h3><p>Din synpunkt har skickats till ByggKalk.</p><div className="feedback-actions"><button className="auth-primary" onClick={onClose}>Stäng</button></div></div>:
    <form onSubmit={submit}><p>Har du upptäckt något som inte fungerar eller har du ett förslag? Skriv det här.</p><label htmlFor="feedback-message">Din synpunkt</label><textarea id="feedback-message" value={message} onChange={event=>setMessage(event.target.value)} maxLength="4000" placeholder="Skriv din feedback här…" required/><p>{message.length}/4000 tecken</p>{error&&<p className="auth-error" role="alert">{error}</p>}<div className="feedback-actions"><button type="button" className="secondary-btn" onClick={onClose} disabled={busy}>Avbryt</button><button type="submit" className="auth-primary" disabled={busy||!message.trim()}><Send size={16}/>{busy?'Skickar…':'Skicka'}</button></div></form>}
  </section>
 </div>;
}
