import React from 'react';

const LABELS={
 dimension:'Dimension',boardWidthMm:'Bräddimension',thicknessMm:'Tjocklek',widthMm:'Bredd',heightMm:'Höjd',
 widthDm:'Bredd',heightDm:'Höjd',trimWidthMm:'Foderbredd',ccMm:'C/C-avstånd',screwDimension:'Skruvdimension',
 stockLengthM:'Inköpslängd',boardLengthM:'Brädlängd',pieceLengthM:'Längd per del',lengthM:'Längd',
 wallLengthM:'Vägglängd',wallHeightM:'Vägghöjd',wastePercent:'Spillpåslag',selection:'Vald dimension / c/c'
};
const DIMENSION_KEYS=new Set(Object.keys(LABELS));
const fmt=value=>typeof value==='number'?new Intl.NumberFormat('sv-SE',{maximumFractionDigits:2}).format(value):String(value);
function collect(value,rows=[],prefix=''){
 if(!value||typeof value!=='object')return rows;
 if(Array.isArray(value)){value.forEach(item=>collect(item,rows,prefix));return rows;}
 Object.entries(value).forEach(([key,item])=>{
  if(item===null||item===undefined||item===''||['id','created_at','updated_at','photo','image','blob'].includes(key))return;
  if(item&&typeof item==='object'){collect(item,rows,prefix);return;}
  if(DIMENSION_KEYS.has(key)){
   const label=LABELS[key],unit=key.endsWith('Mm')||key==='ccMm'?' mm':key.endsWith('Dm')?' dm':key.endsWith('M')||key.endsWith('LengthM')?' m':key==='wastePercent'?' %':'';
   const valueText=typeof item==='boolean'?(item?'Ja':'Nej'):fmt(item)+unit;
   const row=[label,valueText];
   if(!rows.some(existing=>existing[0]===label&&existing[1]===valueText))rows.push(row);
  }
 });
 return rows;
}
export function buildDimensionCards(input={},result={}){
 return collect(input,collect(result));
}
export function ResultMetricCards({cards=[]}){
 if(!cards.length)return null;
 return <div className="metric-grid">{cards.map(([label,value],index)=><div className="metric" key={label+'-'+index}><span>{label}</span><strong>{value}</strong></div>)}</div>;
}
