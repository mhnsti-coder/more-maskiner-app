import React from 'react';

const LABELS={
 dimension:'Dimension',boardWidthMm:'Bräddimension',thicknessMm:'Tjocklek',widthMm:'Bredd',heightMm:'Höjd',
 widthDm:'Bredd',heightDm:'Höjd',trimWidthMm:'Foderbredd',ccMm:'C/C-avstånd',screwDimension:'Skruvdimension',
 stockLengthM:'Inköpslängd',boardLengthM:'Brädlängd',selectedStockLengthM:'Vald standardlängd',pieceLengthM:'Längd per del',lengthM:'Längd',
 wallLengthM:'Vägglängd',wallHeightM:'Vägghöjd',wastePercent:'Spillpåslag',selection:'Vald dimension / c/c'
};
const DIMENSION_KEYS=new Set(Object.keys(LABELS));
const fmt=value=>typeof value==='number'?new Intl.NumberFormat('sv-SE',{maximumFractionDigits:2}).format(value):String(value);
function collect(value,rows=[],skipArrays=false){
 if(!value||typeof value!=='object')return rows;
 if(Array.isArray(value)){
  if(skipArrays)return rows;
  value.forEach(item=>collect(item,rows,skipArrays));
  return rows;
 }
 Object.entries(value).forEach(([key,item])=>{
  if(item===null||item===undefined||item===''||['id','created_at','updated_at','photo','image','blob'].includes(key))return;
  if(item&&typeof item==='object'){collect(item,rows,skipArrays);return;}
  if(DIMENSION_KEYS.has(key)){
   const label=LABELS[key],unit=key.endsWith('Mm')||key==='ccMm'?' mm':key.endsWith('Dm')?' dm':key.endsWith('M')||key.endsWith('LengthM')?' m':key==='wastePercent'?' %':'';
   const valueText=typeof item==='boolean'?(item?'Ja':'Nej'):fmt(item)+unit;
   const row=[label,valueText];
   if(!rows.some(existing=>existing[0]===label&&existing[1]===valueText))rows.push(row);
  }
 });
 return rows;
}
export function buildDimensionCards(input={},result={},calculationType=''){
 const rows=collect(input);
 // Result arrays often contain comparison alternatives, not selected dimensions.
 collect(result,rows,true);
 if(calculationType==='trall'){
  return rows.filter(([label])=>label!=='Brädlängd'&&label!=='Inköpslängd');
 }
 return rows;
}
const dimensionGroups={
 'Inköpslängd':'stockLength','Brädlängd':'stockLength','Vald standardlängd':'stockLength','Längd per bräda':'stockLength',
 'Spillpåslag':'waste','Spill':'waste',
 'C/C-avstånd':'cc','Centrumavstånd':'cc','Vald dimension / c/c':'cc'
};
export function removeDuplicateDimensionCards(dimensions=[],resultCards=[]){
 return dimensions.filter(([label,value])=>!resultCards.some(card=>
  dimensionGroups[label]&&dimensionGroups[label]===dimensionGroups[card.label]&&String(value)===String(card.value)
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
 return <div className="metric-grid">{cards.map(([label,value],index)=><div className="metric" key={label+'-'+index}><span>{label}</span><strong>{value}</strong></div>)}</div>;
}
