import React,{useState} from 'react';
import {Eye,Lock,Building2} from 'lucide-react';

export default function CompanyInsight({companies,onEnterCompany}){
 const [companyId,setCompanyId]=useState('');
 const [error,setError]=useState('');
 const selectedCompany=companies.find(company=>company.id===companyId);
 return <details className="admin-collapsible company-insight">
  <summary><span><Eye size={18}/> Företagsinsyn</span><small>Välj ett företag för att granska dess projekt och sparade beräkningar – endast läsning</small></summary>
  <section className="admin-history">
   <div className="company-insight-warning"><Lock size={16}/><span>Endast läsning. Inget kan ändras, skapas eller raderas här. Varje insynstillfälle loggas.</span></div>
   <label>Välj företag<select value={companyId} onChange={event=>{setCompanyId(event.target.value);setError('')}}><option value="">Välj företag</option>{companies.map(company=><option key={company.id} value={company.id}>{company.name}</option>)}</select></label>
   {selectedCompany&&<div className="company-insight-selected">
    <div><Building2 size={18}/><span><b>{selectedCompany.name}</b><small>Valt företag</small></span></div>
    <button type="button" className="auth-primary" onClick={()=>onEnterCompany?.(selectedCompany)}><Eye size={16}/> Öppna företagets projekt och beräkningar</button>
   </div>}
   {error&&<p className="auth-error">{error}</p>}
  </section>
 </details>;
}
