import { jsPDF } from 'jspdf';
import { BYGGKALK_LOGO_JPEG } from './byggkalkLogo';
export { jsPDF };

const pdfLabels = {
  area:'Yta', item:'Dimension', group:'Virke', waste:'Spill', length:'Längd',
  type:'Materialtyp', kind:'Typ', value:'Värde', excelLpm:'Beräknad löpmeter', excelBoards:'Beräknat antal brädor', boardLengthM:'Brädlängd', recommendedLpm:'Rekommenderad löpmeter', recommendedBoards:'Rekommenderat antal brädor',
  lengthM:'Längd', heightM:'Höjd', wallLengthM:'Väggens längd', wallHeightM:'Väggens höjd',
  boardWidthMm:'Brädans bredd', gapMm:'Mellanrum', stockLengthM:'Inköpslängd',
  boardStockLengthM:'Panelbrädans inköpslängd', battenStockLengthM:'Lockläktens inköpslängd',
  battenWidthMm:'Lockläktens bredd', wastePercent:'Spillpåslag',
  boardCount:'Antal brädor', jointCount:'Antal skarvar', coveredWidthMm:'Beräknad täckbredd',
  endAdjustmentMm:'Justering vid ändarna', boards:'Brädor', battens:'Lockläkt',
  pieces:'Antal delar', pieceLengthM:'Längd per del', theoreticalLpm:'Beräknad löpmeter',
  wasteLpm:'Spill i löpmeter', totalWithWasteLpm:'Löpmeter inklusive spill',
  recommendedStockLengths:'Rekommenderat antal inköpslängder', formula:'Beräkningsprincip',
};
const pdfLabel = key => pdfLabels[key] || String(key).replace(/([A-Z])/g,' $1').replace(/[_-]+/g,' ').replace(/^./,s=>s.toUpperCase());
const pdfValue = (key,value) => {
  if (value === null || value === undefined || value === '') return '–';
  if (typeof value === 'boolean') return value ? 'Ja' : 'Nej';
  if (typeof value === 'number') {
    const number = new Intl.NumberFormat('sv-SE',{maximumFractionDigits:2}).format(value);
    if (['lengthM','heightM','wallLengthM','wallHeightM','stockLengthM','boardStockLengthM','battenStockLengthM','pieceLengthM','boardLengthM','length'].includes(key)) return number+' m';
    if (['boardWidthMm','gapMm','battenWidthMm','coveredWidthMm','endAdjustmentMm','item','dimension','width','height'].includes(key)) return number+' mm';
    if (['wastePercent','waste'].includes(key)) return number+' %';
    if (['theoreticalLpm','wasteLpm','totalWithWasteLpm','recommendedLpm','excelLpm'].includes(key)) return number+' löpm';
    if (['pieces','boardCount','jointCount','recommendedStockLengths','recommendedBoards','excelBoards','quantity','count'].includes(key)) return number+' st';
    if (['area','areaM2'].includes(key)) return number+' m²';
    return number;
  }
  if (key==='group') return ({ohyvlat:'Ohyvlat virke',hyvlat:'Hyvlat virke',spontat:'Spontat virke',panel:'Panel'}[String(value).toLowerCase()] || String(value));
  if (key==='type') return ({material:'Material',boards:'Brädor',boardAndBatten:'Panel med lockläkt',fence:'Staket'}[String(value)] || String(value));
  if (key==='kind') return ({boards:'Brädor',battens:'Lockläkt',material:'Material'}[String(value)] || String(value));
  return String(value);
};

const fmt = value => {
  if (value === null || value === undefined || value === '') return '–';
  if (typeof value === 'boolean') return value ? 'Ja' : 'Nej';
  if (typeof value === 'number') return new Intl.NumberFormat('sv-SE',{maximumFractionDigits:2}).format(value);
  return String(value);
};

function flatten(value, prefix='', depth=0, output=[], valueKey='') {
  if (depth > 4 || value === null || value === undefined) return output;
  if (Array.isArray(value)) {
    value.forEach((item,index)=>flatten(item, prefix ? prefix+' · '+(index+1) : String(index+1), depth+1, output, valueKey));
  } else if (typeof value === 'object') {
    Object.entries(value).forEach(([key,item])=>{
      if (['id','created_at','updated_at','createdAt','updatedAt'].includes(key) || typeof item === 'function') return;
      flatten(item, prefix ? prefix+' / '+pdfLabel(key) : pdfLabel(key), depth+1, output, key);
    });
  } else output.push([prefix || 'Uppgift',pdfValue(valueKey,value)]);
  return output;
}

export async function downloadReportPdf({companyName,title,subtitle='',sections=[],filename='byggkalk-underlag'}) {
  const pdf = new jsPDF({orientation:'portrait',unit:'mm',format:'a4'});
  const left=16, right=194, bottom=278;
  let y=18;
  const pageHeader=()=>{
    pdf.setFont('helvetica','bold');pdf.setFontSize(8);pdf.setTextColor(145,35,42);
    pdf.text('BYGGKALK',left,10);
    pdf.setFont('helvetica','normal');pdf.setTextColor(90,90,90);
    pdf.text(String(companyName||'Företag'),right,10,{align:'right'});
    pdf.setDrawColor(210,210,210);pdf.line(left,13,right,13);
  };
  const pageFooter=()=>{
    const pages=pdf.getNumberOfPages();
    for(let i=1;i<=pages;i++){pdf.setPage(i);pdf.setFont('helvetica','normal');pdf.setFontSize(8);pdf.setTextColor(120,120,120);pdf.text('Skapat '+new Date().toLocaleDateString('sv-SE')+' · '+companyName, left, 288);pdf.text(i+' / '+pages,right-17,288,{align:'right'});pdf.addImage('data:image/jpeg;base64,'+BYGGKALK_LOGO_JPEG,'JPEG',right-14,279,14,14);}
  };
  pageHeader();
  pdf.setFont('helvetica','bold');pdf.setFontSize(18);pdf.setTextColor(25,25,25);
  const titleLines=pdf.splitTextToSize(String(title||'ByggKalk-underlag'),right-left);
  pdf.text(titleLines,left,y);y+=titleLines.length*8+2;
  if(subtitle){pdf.setFont('helvetica','normal');pdf.setFontSize(10);pdf.setTextColor(80,80,80);const lines=pdf.splitTextToSize(String(subtitle),right-left);pdf.text(lines,left,y);y+=lines.length*5+4;}
  for(const section of sections){
    if(y>bottom-16){pdf.addPage();pageHeader();y=20;}
    pdf.setFont('helvetica','bold');pdf.setFontSize(12);pdf.setTextColor(35,35,35);
    pdf.text(String(section.title||'Uppgifter'),left,y);y+=7;
    const rows=section.rows || flatten(section.data||{});
    for(const [label,value] of rows){
      const labelLines=pdf.splitTextToSize(String(label),64);
      const valueLines=pdf.splitTextToSize(String(value),right-left-70);
      const height=Math.max(labelLines.length,valueLines.length)*4.2+2;
      if(y+height>bottom){pdf.addPage();pageHeader();y=20;}
      pdf.setFont('helvetica','bold');pdf.setFontSize(8);pdf.setTextColor(70,70,70);pdf.text(labelLines,left,y);
      pdf.setFont('helvetica','normal');pdf.setTextColor(25,25,25);pdf.text(valueLines,left+70,y);
      pdf.setDrawColor(232,232,232);pdf.line(left,y+height-1,right,y+height-1);
      y+=height;
    }
    y+=5;
  }
  pageFooter();
  const safe=String(filename).normalize('NFKD').replace(/[^a-zA-Z0-9_-]+/g,'_').replace(/^_+|_+$/g,'').slice(0,80)||'byggkalk-underlag';
  pdf.save(safe+'.pdf');
  return true;
}
