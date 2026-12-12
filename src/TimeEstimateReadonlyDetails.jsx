import React from 'react';
import { buildCompanyInsightTimeEstimate, formatCompanyInsightHours } from './companyInsightTimeEstimate.js';
import './time-estimate-readonly.css';

export default function TimeEstimateReadonlyDetails({estimate}) {
 const summary=buildCompanyInsightTimeEstimate(estimate.input_values,estimate.result_values);
 return <div className="company-insight-time-estimate">
  <section className="company-insight-time-lines"><div className="panel-heading"><h3>Arbetsmoment</h3></div>
   {!summary.lines.length?<p>Inga arbetsmoment finns sparade i tidsuppskattningen.</p>:summary.lines.map((line,index)=><article className="company-insight-time-line" key={line.id}>
    <div className="company-insight-time-line-heading"><span className="company-insight-time-index">{index+1}</span><div><h4>{line.activity}</h4><small>{line.category}{line.point?' · Punkt '+line.point:''}</small></div></div>
    <div className="company-insight-time-values"><div><span>Mängd</span><b>{line.quantity}</b></div><div><span>Referenstid</span><b>{formatCompanyInsightHours(line.referenceHours)}</b></div><div><span>Egen uppskattad tid</span><b>{formatCompanyInsightHours(line.ownHours)}</b></div></div>
    {line.referenceStatus&&<p className="company-insight-time-note">{line.referenceStatus}</p>}
   </article>)}
  </section>
  <section className="company-insight-time-totals"><h3>Sammanställning</h3><div><span>Total referenstid</span><b>{formatCompanyInsightHours(summary.referenceTotal)}</b></div><div><span>Total egen uppskattad tid</span><b>{formatCompanyInsightHours(summary.ownTotal)}</b></div>{summary.missingReferenceCount>0&&<small>{summary.missingReferenceCount} arbetsmoment saknar beräkningsbar referenstid.</small>}</section>
 </div>;
}
