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
 const result=item.result_values||{};
 if(item.calculation_type==='time_estimate'){
  const fmtHours=value=>new Intl.NumberFormat('sv-SE',{maximumFractionDigits:2}).format(Number(value)||0)+' h';
  return [
   {label:'Arbetsmoment',value:String(item.input_values?.lines?.length||0)},
   {label:'Total referenstid',value:fmtHours(result.totalReferenceHours)},
   {label:'Total egen uppskattad tid',value:fmtHours(result.totalOwnHours)}
  ];
 }
 const ignored=new Set(['group','sourceRule','source_rule','kind','type','mode','unit','label','id','key']);
 return Object.entries(result).flatMap(([key,value])=>{
  if(ignored.has(key)||value===null||value===undefined||typeof value==='object'||typeof value==='boolean'||value==='')return [];
  const numeric=typeof value==='number'?value:Number(value);
  const label=RESULT_LABELS[key];
  if(!label||!Number.isFinite(numeric))return [];
  return [{label,value:new Intl.NumberFormat('sv-SE',{maximumFractionDigits:2}).format(numeric)+(RESULT_UNITS[key]?' '+RESULT_UNITS[key]:'')}];
 });
}
export function ResultMetricCards({cards=[]}){
 if(!cards.length)return null;
 return <div className="metric-grid">{cards.map((entry,index)=>{const [label,value]=Array.isArray(entry)?entry:[entry?.label,entry?.value];return label===undefined||value===undefined?null:<div className="metric" key={label+'-'+index}><span>{label}</span><strong>{value}</strong></div>;})}</div>;
}
