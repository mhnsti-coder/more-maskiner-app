import React from 'react';

const fmt=value=>typeof value==='number'?new Intl.NumberFormat('sv-SE',{maximumFractionDigits:2}).format(value):String(value);
const clean=value=>value===null||value===undefined||String(value).trim()===''?null:String(value).trim();
const uniqueValues=values=>[...new Set(values.map(clean).filter(Boolean))];
const card=(label,values,unit=' mm')=>{
 const selected=uniqueValues(values);
 return selected.length?[[label,selected.join(', ')+unit]]:[];
};

// Only read fields that are actual selectable material dimensions in each calculator.
// Never recursively inspect measurements, intermediate values or alternative result rows.
export function buildDimensionCards(input={},result={},calculationType=''){
 const type=calculationType==='fence'||calculationType==='cladding'?'fence':calculationType;
 if(type==='material'){
  const group=input.group;
  if(!['ohyvlat','hyvlat','spontat','panel','reglarCc'].includes(group))return [];
  const selected=clean(input.item);
  return selected?[[group==='reglarCc'?'Vald dimension':'Vald dimension',selected+(String(selected).includes('mm')?'':' mm')]]:[];
 }
 if(type==='wall'){
  const surfaces=Array.isArray(input.surfaces)?input.surfaces:[];
  const values=uniqueValues(surfaces.filter(Boolean).map(surface=>surface.selection));
  if(!values.length)return [];
  const isCc=input.group==='reglarCc';
  return [[isCc?'Valt C/C-avstånd':'Vald dimension',values.join(', ')+(isCc?' mm c/c':' mm')]];
 }
 if(type==='trall')return card('Tralldimension',[input.dimension]);
 if(type==='fence'){
  const mode=input.mode||'fence';
  const rows=card(mode==='cladding'?'Paneldimension':'Bräddimension',[input.boardWidthMm]);
  if(mode==='cladding')rows.push(...card('Lockläktsdimension',[input.battenWidthMm]));
  return rows;
 }
 if(type==='trim'||type==='openings'){
  const rows=Array.isArray(input.rows)?input.rows:[];
  return card('Foderbredd',rows.filter(Boolean).map(row=>row.trimWidth), ' mm');
 }
 return [];
}
export function removeDuplicateDimensionCards(dimensions=[],resultCards=[]){
 return dimensions.filter(([label,value])=>!resultCards.some(card=>
  String(card.label).toLocaleLowerCase('sv-SE')===String(label).toLocaleLowerCase('sv-SE')&&String(card.value)===String(value)
 ));
}

const RESULT_LABELS={
 totalAreaM2:'Total yta',totalArea:'Total yta',
 stockLengthM:'Längd per bräda',boardLengthM:'Längd per bräda',
 wastePercent:'Spill',excelLpm:'Beräknad löpmeter',totalExcelLpm:'Beräknad löpmeter',
 totalExcelPieces:'Antal längder',excelPieces:'Antal längder',
 totalStandingStuds:'Antal stående reglar',standingStuds:'Antal stående reglar',
 totalExcelWithWaste:'Antal längder inklusive spill',excelWithWaste:'Antal längder inklusive spill',
 totalTheoreticalLpm:'Teoretisk löpmeter',theoreticalLpm:'Teoretisk löpmeter',
 recommendedPurchaseLengths:'Rekommenderade inköpslängder',
 recommendedPurchaseCount:'Rekommenderade inköpslängder',
 recommendedPieces:'Rekommenderat antal',recommendedBoards:'Rekommenderat antal brädor',
 recommendedLpm:'Rekommenderad löpmeter',recommendedCount:'Rekommenderat antal',
 tileCount:'Antal takpannor',purchasePallets:'Hela pallar',
 recommendedTrimLpm:'Rekommenderad fodermängd',revealLpm:'Smyglängd',
 joists:'Antal bjälkar',ccMm:'Centrumavstånd',recommendedScrews:'Rekommenderat antal skruv',
 boardCount:'Antal brädor',pieces:'Antal delar',totalLpm:'Total löpmeter',
 areaM2:'Yta',ridgeCount:'Antal nockpannor'
};
const RESULT_UNITS={
 totalAreaM2:'m²',totalArea:'m²',stockLengthM:'m',boardLengthM:'m',
 wastePercent:'%',excelLpm:'löpmeter',totalExcelLpm:'löpmeter',
 totalTheoreticalLpm:'löpmeter',theoreticalLpm:'löpmeter',
 recommendedLpm:'löpmeter',recommendedTrimLpm:'löpmeter',revealLpm:'löpmeter',
 ccMm:'mm',areaM2:'m²'
};
export function buildCalculationResultCards(item={}){
 const result=item.result_values||item.result||{};
 const type=item.calculation_type||item.tool||'';
 const number=(value,unit='')=>value===null||value===undefined||value===''?null:new Intl.NumberFormat('sv-SE',{maximumFractionDigits:2}).format(Number(value))+(unit?' '+unit:'');
 const add=(label,value)=>value===null||value===undefined||value===''?[]:[{label,value:String(value)}];
 if(type==='time_estimate'){
  const fmtHours=value=>number(Number(value)||0,'h');
  return [...add('Arbetsmoment',item.input_values?.lines?.length||0),...add('Total referenstid',fmtHours(result.totalReferenceHours)),...add('Total egen uppskattad tid',fmtHours(result.totalOwnHours))];
 }
 if(type==='roof'){
  const out=[
   ...add('Takarea',number(result.areaM2,'m²')),
   ...add('Takpannor',number(result.tileCount,'st')),
   ...add('Beräknade pallar',number(result.excelPalletsRounded1,'st')),
   ...add('Hela pallar att köpa',number(result.purchasePallets,'st'))
  ];
  if(result.ridgeCount!==null&&result.ridgeCount!==undefined)out.push(...add('Nockpannor',number(result.ridgeCount,'st')));
  const addMaterial=(label,entry)=>{
   if(!entry)return;
   out.push(...add(label+' – löpmeter',number(entry.totalLpm,'lpm')));
   out.push(...add(label+' – antal längder',number(entry.pieces,'st')));
   if(entry.pieceLengthM!==null&&entry.pieceLengthM!==undefined)out.push(...add(label+' – längd per del',number(entry.pieceLengthM,'m')));
   if(entry.areaM2>0)out.push(...add(label+' – yta',number(entry.areaM2,'m²')));
  };
  addMaterial('Ströläkt',result.strapping);
  addMaterial('Bärläkt',result.batten);
  if(result.roofingMode!=='boards')addMaterial('Lös råspont',result.looseRoofing);
  if(result.roofingMode!=='loose')addMaterial('Råspontluckor',result.roofingBoards);
  return out;
 }
 if(type==='wall'){
  const out=[];
  for(const [label,value,unit] of [
   ['Total yta',result.totalAreaM2,'m²'],['Beräknad löpmeter',result.totalExcelLpm,'lpm'],
   ['Antal längder',result.totalExcelPieces,'st'],['Antal längder inklusive spill',result.totalExcelWithWaste,'st'],
   ['Rekommenderat inköp',result.recommendedPurchaseCount,'st'],['Antal stående reglar',result.totalStandingStuds,'st']
  ])out.push(...add(label,number(value,unit)));
  // Per-wall detail rows are already shown in the dedicated wall breakdown table.
  // Keep the shared result cards to one concise project-wide summary and only
  // show manually entered supplementary timber when it has a real quantity.
  // Show optional structural timber in the same result cards, but omit zero quantities.
  (result.structureLpm?.rows||[]).filter(row=>Number(row.lpm)>0||Number(row.withWasteLpm)>0||Number(row.purchaseCount)>0).forEach(row=>{
   if(Number(row.lpm)>0)out.push(...add(row.label+' – löpmeter',number(row.lpm,'lpm')));
   if(Number(row.withWasteLpm)>0)out.push(...add(row.label+' – löpmeter inklusive spill',number(row.withWasteLpm,'lpm')));
   if(Number(row.purchaseCount)>0)out.push(...add(row.label+' – inköp',number(row.purchaseCount,'st')));
  });
  (result.additionalTimber?.rows||[]).filter(row=>Number(row.count)>0).forEach(row=>{
   out.push(...add(row.label+' – antal',number(row.count,'st')));
   out.push(...add(row.label+' – längd per styck',number(row.lengthM,'m')));
   out.push(...add(row.label+' – total löpmeter',number(row.totalLpm,'lpm')));
  });
  return out;
 }
 if(type==='trall'){
  const out=[];
  for(const [label,value,unit] of [
   ['Beräknad area',result.areaFromDimensionsM2,'m²'],['Antal brädrader',result.rowCount,'st'],
   ['Vald standardlängd',result.selectedStockLengthM,'m'],['Inköp inklusive spill',result.totalPurchaseCount,'st'],
   ['Antal bjälkar',result.joists,'st'],['Centrumavstånd',result.ccMm,'mm'],
   ['Trallskruv',result.recommendedScrews,'st']
  ])out.push(...add(label,number(value,unit)));
  return out;
 }
 if(type==='material'){
  const out=[];
  const map={excelLpm:['Beräknad löpmeter','lpm'],excelBoards:['Beräknat antal längder','st'],recommendedLpm:['Rekommenderad löpmeter','lpm'],recommendedBoards:['Rekommenderat antal brädor','st'],recommendedSheets:['Rekommenderat antal skivor','st'],recommendedCount:['Rekommenderat antal','st'],recommendedKg:['Rekommenderad vikt','kg'],recommendedBlocks:['Rekommenderat antal block','st'],mortarKg:['Torrbruk','kg'],concreteLitres:['Betong','liter'],verticalRebarLpm:['Vertikal armering','lpm'],horizontalRebarLpm:['Horisontell armering','lpm'],excelSheets:['Beräknat antal skivor','st'],excelBlocks:['Beräknat antal block','st'],excelKg:['Beräknad vikt','kg'],excelQuantity:['Beräknad mängd','st'],recommendedScrews:['Rekommenderat antal skruv','st']};
  Object.entries(map).forEach(([key,[label,unit]])=>out.push(...add(label,number(result[key],unit))));
  return out;
 }
 if(type==='trim'||type==='openings'){
  const out=[];
  for(const [label,value,unit] of [['Antal enheter',result.rows?.reduce((n,row)=>n+Number(row.count||0),0),'st'],['Total smyg',result.revealLpm,'lpm'],['Beräknat foder',result.excelTrimLpm,'lpm'],['Rekommenderat foder',result.recommendedTrimLpm,'lpm']])out.push(...add(label,number(value,unit)));
  (result.rows||[]).forEach(row=>out.push(...add((row.label||'Öppning')+' – foder',number(row.excelTrimLpm,'lpm'))));
  return out;
 }
 if(type==='fence'||type==='cladding'){
  const out=[];
  const boards=result.boards||{},battens=result.battens||{};
  for(const [label,value,unit] of [['Total yta',result.areaM2,'m²'],['Beräknat antal brädor',result.boardCount,'st'],['Antal lockläkter',result.jointCount,'st'],['Beräknad täckbredd',result.coveredWidthMm,'mm'],['Antal brädor',boards.pieces??boards.recommendedPurchaseCount??boards.recommendedStockLengths,'st'],['Brädlängd',boards.pieceLengthM,'m'],['Antal lockläkt',battens.pieces??battens.recommendedPurchaseCount??battens.recommendedStockLengths,'st'],['Lockläktslängd',battens.pieceLengthM,'m']])out.push(...add(label,number(value,unit)));
  return out;
 }
 if(type==='cubic')return [
  ...add('Löpmeter per m³',number(result.lpmPerM3,'m')),
  ...add('Antal stycken per m³',number(result.piecesPerM3,'st')),
  ...add('Total löpmeter',number(result.totalLpm,'m')),
  ...add('Totalt antal stycken',number(result.totalPieces,'st'))
 ];
 if(type==='percent')return [
  ...add('Ursprungligt',number(result.amount,'kr')),
  ...add('Skillnad',number(result.difference,'kr')),
  ...add('Slutresultat',number(result.finalAmount,'kr'))
 ];
 return [];
}
export function ResultMetricCards({cards=[]}){
 if(!cards.length)return null;
 return <div className="metric-grid">{cards.map((entry,index)=>{const [label,value]=Array.isArray(entry)?entry:[entry?.label,entry?.value];return label===undefined||value===undefined?null:<div className="metric" key={label+'-'+index}><span>{label}</span><strong>{value}</strong></div>;})}</div>;
}
