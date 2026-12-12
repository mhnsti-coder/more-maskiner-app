import React, { useMemo, useState } from 'react';
import { calculateFence, calculateBoardAndBatten } from './fenceCladdingCalculations.js';
import { downloadReportPdf } from './pdfExport.js';

const fmt = n => new Intl.NumberFormat('sv-SE',{maximumFractionDigits:2}).format(Number(n)||0);
function NumberField({label,unit,value,onChange,step='0.01'}) {
  return <label className="field"><span>{label}<small>{unit}</small></span><input type="text" inputMode="decimal" value={value} onChange={e=>onChange(e.target.value)} step={step}/></label>;
}
function Metric({label,value,sub}) { return <div className="metric"><span>{label}</span><strong>{value}</strong>{sub&&<small>{sub}</small>}</div>; }

export default function FenceCladdingCalculator({initialMode='fence',initialValue=null,initialTitle='',editingId='',companyId='',companyName='',companyLogoPath='',projects=[],onSaveCalculation}) {
  const mode=initialMode==='cladding'?'cladding':'fence';
  const [fence,setFence]=useState(()=>({...{lengthM:'10',heightM:'1.8',boardWidthMm:'95',gapMm:'20',stockLengthM:'4.8',wastePercent:'10'},...(initialValue?.mode==='fence'?initialValue:{})}));
  const [wall,setWall]=useState(()=>({...{wallLengthM:'8',wallHeightM:'2.4',boardWidthMm:'95',gapMm:'25',battenWidthMm:'45',boardStockLengthM:'4.8',battenStockLengthM:'4.8',wastePercent:'5'},...(initialValue?.mode==='cladding'?initialValue:{})}));
  const [error,setError]=useState('');
  const [calculationTitle,setCalculationTitle]=useState(initialTitle||'');
  const [projectId,setProjectId]=useState('');
  const [newProjectName,setNewProjectName]=useState('');
  const [saving,setSaving]=useState(false);
  const [saveMessage,setSaveMessage]=useState('');
  const [recordId,setRecordId]=useState(editingId||'');
  const update=(setter,key,value)=>{setError('');setter(x=>({...x,[key]:value}));};
  const result=useMemo(()=>{try{return mode==='fence'?calculateFence(fence):calculateBoardAndBatten(wall)}catch(e){return {error:e.message}}},[mode,fence,wall]);
  const d=mode==='fence'?fence:wall, setD=mode==='fence'?setFence:setWall;
  const line=(name,v)=> <div className="materials-list"><div><span>{name}</span><b>{fmt(v.theoreticalLpm)} lpm</b></div><div><span>Spill ({fmt(d.wastePercent)} %)</span><b>{fmt(v.wasteLpm)} lpm</b></div><div><span>Med spill</span><b>{fmt(v.totalWithWasteLpm)} lpm</b></div><div><span>Inköpsförslag à {fmt(v.stockLengthM)} m</span><b>{fmt(v.recommendedStockLengths)} st</b></div></div>;
  const pageTitle=mode==='fence'?'Staket':'Fasad & panel';
  const saveCalculation=async destination=>{if(result.error)return;if(!onSaveCalculation){setSaveMessage('Sparfunktionen är inte tillgänglig.');return;}if(destination==='project'&&!projectId){setSaveMessage('Välj ett projekt först.');return;}if(destination==='new'&&!newProjectName.trim()){setSaveMessage('Ange ett projektnamn först.');return;}setSaving(true);setSaveMessage('');try{const saved=await onSaveCalculation({title:calculationTitle.trim()||pageTitle,input:{mode,...d},result,projectId:destination==='project'?projectId:'',newProjectName:destination==='new'?newProjectName.trim():'',editingId:recordId});if(saved?.recordId)setRecordId(saved.recordId);if(destination==='saved'){setProjectId('');setNewProjectName('');setSaveMessage('Sparat under Sparade beräkningar.');}else{setProjectId(saved?.projectId||'');setNewProjectName('');setSaveMessage(destination==='new'?'Projektet skapades och beräkningen sparades.': 'Sparat till projektet '+(projects.find(project=>project.id===saved?.projectId)?.name||'')+'.');}}catch(e){setSaveMessage(e.message||'Kunde inte spara beräkningen.');}finally{setSaving(false);}};
  const exportPdf=async()=>{if(result.error)return;const purchaseRows=mode==='fence'?[['Staketbrädor '+fmt(d.boardWidthMm)+' mm',fmt(result.boards.recommendedStockLengths)+' st à '+fmt(result.boards.stockLengthM)+' m']]:[['Panelbrädor '+fmt(d.boardWidthMm)+' mm',fmt(result.boards.recommendedStockLengths)+' st à '+fmt(result.boards.stockLengthM)+' m'],['Lockläkt '+fmt(d.battenWidthMm)+' mm',fmt(result.battens.recommendedStockLengths)+' st à '+fmt(result.battens.stockLengthM)+' m']];const selectedProject=projects.find(project=>project.id===projectId);await downloadReportPdf({companyId,companyName,companyLogoPath,title:pageTitle,subtitle:'Inköpslista och beräkningsunderlag från ByggKalk',marking:selectedProject?.name||'',calculationName:calculationTitle.trim(),purchaseRows,sections:[{title:'Utförande och beräkningsförutsättningar',data:d},{title:'Beräkning och kontroll',data:result}],filename:'byggkalk-'+pageTitle});};
  return <div className="tool-content">
    <section className="page-heading"><div><div className="eyebrow">BYGGKALK / BERÄKNINGAR</div><h1>{pageTitle}</h1><p>{mode==='fence'?'Beräkna stående staketbrädor med dina valda dimensioner och mellanrum.':'Beräkna panelbrädor och lockläkt för fasaden med dina valda dimensioner och mellanrum.'}</p></div></section>
    <div className="workspace">
      <section className="input-panel"><div className="panel-heading"><div><span className="step">01</span><div><h2>Indata</h2><p>{mode==='fence'?'Fyll i måtten för staketet':'Fyll i fasadens och materialens mått'}</p></div></div></div>
        {mode==='fence'?<>
          <div className="field-grid"><NumberField label="Staketets längd" unit="m" value={fence.lengthM} onChange={v=>update(setFence,'lengthM',v)}/><NumberField label="Staketets höjd" unit="m" value={fence.heightM} onChange={v=>update(setFence,'heightM',v)}/></div>
          <div className="field-grid"><NumberField label="Brädans bredd" unit="mm" value={fence.boardWidthMm} onChange={v=>update(setFence,'boardWidthMm',v)}/><NumberField label="Fritt mellanrum" unit="mm" value={fence.gapMm} onChange={v=>update(setFence,'gapMm',v)}/></div>
          <div className="field-grid"><NumberField label="Inköpslängd" unit="m" value={fence.stockLengthM} onChange={v=>update(setFence,'stockLengthM',v)}/><NumberField label="Spill" unit="%" value={fence.wastePercent} onChange={v=>update(setFence,'wastePercent',v)}/></div>
        </>:<>
          <div className="field-grid"><NumberField label="Väggens längd" unit="m" value={wall.wallLengthM} onChange={v=>update(setWall,'wallLengthM',v)}/><NumberField label="Väggens höjd" unit="m" value={wall.wallHeightM} onChange={v=>update(setWall,'wallHeightM',v)}/></div>
          <div className="field-grid"><NumberField label="Panelbrädans bredd" unit="mm" value={wall.boardWidthMm} onChange={v=>update(setWall,'boardWidthMm',v)}/><NumberField label="Fritt mellanrum" unit="mm" value={wall.gapMm} onChange={v=>update(setWall,'gapMm',v)}/></div>
          <div className="field-grid"><NumberField label="Lockläktens bredd" unit="mm" value={wall.battenWidthMm} onChange={v=>update(setWall,'battenWidthMm',v)}/><NumberField label="Spill" unit="%" value={wall.wastePercent} onChange={v=>update(setWall,'wastePercent',v)}/></div>
          <div className="field-grid"><NumberField label="Panelbrädans inköpslängd" unit="m" value={wall.boardStockLengthM} onChange={v=>update(setWall,'boardStockLengthM',v)}/><NumberField label="Lockläktens inköpslängd" unit="m" value={wall.battenStockLengthM} onChange={v=>update(setWall,'battenStockLengthM',v)}/></div>
        </>}
        <p className="formula-note">Beräkningen avser stående material. Spill redovisas separat. Inköpsförslaget är en avrundning av löpmeter till vald inköpslängd, inte en kapoptimering.</p>
      </section>
      <section className="result-panel"><div className="result-head"><div><span className="eyebrow">RESULTAT</span><h2>{mode==='fence'?'Staket':'Panel med lockläkt'}</h2></div></div>
        {result.error?<div className="warning-box">{result.error}</div>:<>
          <div className="metric-grid">
            <Metric label={mode==='fence'?'Antal staketbrädor':'Antal panelbrädor'} value={fmt(result.boardCount)+' st'}/>
            {mode==='cladding'&&<Metric label="Antal lockläkter" value={fmt(result.jointCount)+' st'} sub="En per skarv mellan panelbrädor"/>}
            <Metric label="Beräknad täckbredd" value={fmt(result.coveredWidthMm)+' mm'} sub={`Ändjustering: ${fmt(result.endAdjustmentMm)} mm`}/>
          </div>
          <h3>{mode==='fence'?'Staketbrädor':'Panelbrädor'}</h3>{line('Brädor',result.boards)}
          {mode==='cladding'&&<><h3>Lockläkt</h3>{line('Lockläkt',result.battens)}</>}
          <div className="hint">Kantavslut, hörn, över-/underliggande konstruktion och infästning ingår inte. De kan läggas till separat när behov och utförande är bestämda.</div>
          <p className="formula-note">{result.formula}</p>
        </>}
        <div className="save-destination-panel">
          <div className="save-destination-row"><label><span>Namn på beräkningen (valfritt)</span><input value={calculationTitle} onChange={e=>setCalculationTitle(e.target.value)} placeholder="Namn på beräkningen"/></label><button className="primary-btn" onClick={()=>saveCalculation('saved')} disabled={!!result.error||saving}>Spara beräkning</button></div>
          <div className="save-destination-row"><label><span>Spara till projekt</span><select value={projectId} onChange={e=>setProjectId(e.target.value)}><option value="">Välj projekt</option>{projects.map(project=><option key={project.id} value={project.id}>{project.name}</option>)}</select></label><button className="primary-btn" onClick={()=>saveCalculation('project')} disabled={!!result.error||saving||!projectId}>Spara till projekt</button></div>
          <div className="save-destination-row"><label><span>Skapa nytt projekt</span><input value={newProjectName} onChange={e=>setNewProjectName(e.target.value)} placeholder="Projektnamn"/></label><button className="primary-btn" onClick={()=>saveCalculation('new')} disabled={!!result.error||saving||!newProjectName.trim()}>Skapa projekt och spara</button></div>
          {saveMessage&&<p className="project-save-status" role="status">{saveMessage}</p>}
        </div>
        <div className="pdf-action-row"><button className="primary-btn" onClick={exportPdf} disabled={!!result.error}>Visa PDF</button></div>
      </section>
    </div>
  </div>;
}
