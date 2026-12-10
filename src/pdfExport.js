import { jsPDF } from 'jspdf';
import { BYGGKALK_PDF_MARK } from './byggkalkPdfMark.js';
import { supabase } from './supabase.js';
export { jsPDF };
export function addByggKalkPdfFooter(pdf, pageWidth = 210) {
  const pageCount = pdf.getNumberOfPages();
  for (let page = 1; page <= pageCount; page += 1) {
    pdf.setPage(page);
    pdf.addImage(BYGGKALK_PDF_MARK, 'JPEG', pageWidth - 30, 279, 14, 14);
  }
}


const pdfLabels = {
  virkesgrupp:'Virkesgrupp', virkeslangd:'Virkeslängd', spill:'Spillpåslag', ytor:'Ytor',
  yta:'Yta', langd:'Längd', hojd:'Höjd', dimensionEllerCc:'Dimension / c/c-avstånd', gavel:'Gavel',
  takpannetyp:'Takpannetyp', berakningssatt:'Beräkningssätt', nocklangd:'Nocklängd', takfotTillNock:'Takfot till nock',
  takarea:'Takarea', valdaInkopslangder:'Valda inköpslängder', strolakt:'Ströläkt', barlakt:'Bärläkt',
  raspont:'Råspont', raspontlucka:'Råspontlucka', rekommenderadLangd:'Rekommenderad brädlängd',
  spillForValdLangd:'Beräknat spill för vald längd', valdBrädlängd:'Vald brädlängd', antalBjalkar:'Antal bjälkar',
  centrumavstand:'Centrumavstånd', skruv:'Skruv', totalYta:'Total yta',
  beraknadLopmeter:'Beräknad löpmeter', rekommenderadeInkopslangder:'Rekommenderade inköpslängder',
  antalTakpannor:'Antal takpannor', helaPallar:'Hela pallar att köpa', nockpannor:'Nockpannor',
  strolaktLopmeter:'Ströläkt, löpmeter', barlaktLopmeter:'Bärläkt, löpmeter',
  totalSmyg:'Total smyg', beraknatFoder:'Beräknat foder', rekommenderatFoder:'Rekommenderat foder',
  fonsterOchDorrar:'Fönster och dörrar', rad:'Rad', typ:'Typ', bredd:'Bredd', antal:'Antal', foderbredd:'Foderbredd',
  // Takberäkning
  mode:'Beräkningssätt', dimensions:'Mått', dimension:'Dimension', areaM2:'Yta (m²)', rowsByLength:'Rader per brädlängd', ridge:'Nocklängd', slope:'Takfot till nock',
  batten:'Bärläktens längd', strapping:'Ströläktens längd', loose:'Råspontens längd', board:'Råspontluckans längd',
  tilesPerM2:'Takpannor per m²', tileCount:'Antal takpannor', palletExact:'Exakt antal pallar',
  excelPalletsRounded1:'Antal pallar enligt Excel (avrundat till en decimal)',
  purchasePallets:'Antal pallar att köpa', ridgeCount:'Antal nockpannor',
  totalLpm:'Total löpmeter', pieces:'Antal längder', pieceLengthM:'Längd per del',
  coverageM2PerPiece:'Täckning per del', coverageM2:'Täckning per skiva',
  // Trall
  long:'Långsida', short:'Kortsida', areaFromDimensionsM2:'Yta enligt mått',
  areaMismatch:'Avvikelse mellan angiven yta och mått', boardsPerM:'Brädor per meter',
  rows:'Rader', boardLengthM:'Brädlängd', runs:'Antal längder',
  boardsPerCoveringMeter:'Brädor per täckande meter', boardCount:'Antal brädor',
  joists:'Antal bjälkar', excelScrews:'Skruv enligt Excel', recommendedScrews:'Rekommenderat antal skruv',
  ccMm:'Centrumavstånd', screwDimension:'Skruvdimension', screwsPerM2:'Skruv per m²',
  // Reglar, stomme och panel
  stock:'Inköpslängd', selection:'Vald dimension / c/c', length:'Längd',
  height:'Höjd', gable:'Gavel', isGable:'Är gavel', hasSyll:'Har syll',
  hasHammarband:'Har hammarband', hasBarlina:'Har bärlina',
  surfaces:'Ytor', label:'Benämning', count:'Antal', width:'Bredd',
  wallLengthM:'Väggens längd', wallHeightM:'Väggens höjd',
  boardWidthMm:'Panelbrädans bredd', gapMm:'Mellanrum',
  coveredWidthMm:'Total täckbredd', endAdjustmentMm:'Justering vid ändarna',
  jointCount:'Antal skarvar', wastePercent:'Spillpåslag',
  totalAreaM2:'Total yta', totalTheoreticalLpm:'Teoretisk total löpmeter',
  totalExcelLpm:'Total löpmeter enligt Excel', totalExcelPieces:'Antal längder enligt Excel',
  totalExcelWithWaste:'Total mängd inklusive spill', totalStandingStuds:'Antal stående reglar',
  recommendedPurchaseCount:'Rekommenderat antal inköpslängder',
  standingStudCount:'Antal stående reglar', ratePerM2:'Åtgång per m²',
  theoreticalLpm:'Teoretisk löpmeter', excelLpm:'Löpmeter enligt Excel',
  excelPieces:'Antal längder enligt Excel', excelWithWaste:'Antal längder inklusive spill',
  recommendedPieces:'Rekommenderat antal längder',
  structureLpm:'Kompletterande konstruktionsvirke',
  additionalTimber:'Övrigt kompletterande virke',
  totalPieces:'Totalt antal delar', totalLpm:'Total löpmeter',
  // Fönster, dörrar, smyg och foder
  kind:'Typ', widthDm:'Bredd', heightDm:'Höjd', trimWidth:'Foderbredd',
  trimWidthMm:'Foderbredd', totalDm:'Total längd i decimeter',
  revealLpm:'Smygens längd', excelTrimLpm:'Foder enligt Excel',
  recommendedTrimLpm:'Rekommenderad fodermängd',
  trimAllowanceMPerUnit:'Fodertillägg per enhet',
  windowRows:'Antal fönsterrader', doorRows:'Antal dörrrader',
  // Material och generella beräkningsfält
  item:'Dimension / material', group:'Virkesgrupp', value:'Värde',
  excelLpm:'Löpmeter enligt Excel', excelBoards:'Antal brädor enligt Excel',
  recommendedLpm:'Rekommenderad löpmeter', recommendedBoards:'Rekommenderat antal brädor',
  excelSheets:'Antal skivor enligt Excel', recommendedSheets:'Rekommenderat antal skivor',
  excelBlocks:'Antal block enligt Excel', recommendedBlocks:'Rekommenderat antal block',
  excelKg:'Vikt enligt Excel', recommendedKg:'Rekommenderad vikt',
  excelQuantity:'Antal enligt Excel', recommendedCount:'Rekommenderat antal',
  mortarKg:'Åtgång bruk', jointType:'Fogtyp', concreteLitres:'Betongvolym i liter',
  verticalRebarLpm:'Längsgående armering', horizontalRebarLpm:'Tvärgående armering',
  purchaseUnit:'Inköpsenhet', theoretical:'Teoretisk mängd',
  wasteAmount:'Spillmängd', withWaste:'Mängd inklusive spill',
  formula:'Beräkningsprincip', sourceRule:'Beräkningsprincip',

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
Object.assign(pdfLabels, {
  thicknessMm:'Tjocklek', widthMm:'Bredd', m3PerLpm:'Kubikmeter per löpmeter',
  withWasteLpm:'Löpmeter inklusive spill', totalPurchaseCount:'Totalt inköpsantal',
  lineTotal:'Radtotal', materialTotal:'Materialtotal', packCount:'Antal förpackningar',
  lpmPerM2:'Löpmeter per m²', purchasedLpm:'Inköpt löpmeter', baseBoards:'Grundantal brädor',
  studLengthM:'Regellängd', wallLength:'Vägglängd', wallHeight:'Vägghöjd',
  stockLength:'Inköpslängd', baseStudCount:'Grundantal reglar',
  excelResultWithWaste:'Excelresultat inklusive spill', sourceFormula:'Beräkningsformel',
  allowedGroups:'Tillåtna materialgrupper', configuredSurfaces:'Inställda ytor',
  purchaseCount:'Inköpsantal', boardGroups:'Brädgrupper', withWaste:'Inklusive spill',
  roofType:'Taktyp', ridgeLengthM:'Nocklängd', knownAreaM2:'Känd takyta',
  battenLengthM:'Bärläktslängd', strappingLengthM:'Ströläktslängd',
  looseRoofingLengthM:'Råspontslängd', roofBoardLengthM:'Råspontluckans längd',
  hasKnownArea:'Angiven takyta finns', strappingLpm:'Ströläkt, löpmeter',
  battenLpm:'Bärläkt, löpmeter', looseRoofingLpm:'Råspont, löpmeter',
  roofingBoards:'Råspontluckor'
});
const pdfLabel = key => pdfLabels[key] || 'Övrig uppgift';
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
  if (key==='type') return ({material:'Material',boards:'Brädor',boardAndBatten:'Panel med lockläkt',fence:'Staket',window:'Fönster',door:'Dörr'}[String(value)] || String(value));
  if (key==='kind') return ({boards:'Brädor',battens:'Lockläkt',material:'Material',window:'Fönster',door:'Dörr'}[String(value)] || String(value));
  if (key==='mode') return ({area:'Yta',dimensions:'Mått'}[String(value)] || String(value));
  const translatedValues = {
    area:'Yta', dimensions:'Mått', material:'Material', boards:'Brädor',
    boardAndBatten:'Panel med lockläkt', fence:'Staket', window:'Fönster', door:'Dörr',
    ohyvlat:'Ohyvlat virke', hyvlat:'Hyvlat virke', spontat:'Spontat virke', panel:'Panel',
    yes:'Ja', no:'Nej', true:'Ja', false:'Nej'
  };
  const raw=String(value);
  return translatedValues[raw] || translatedValues[raw.toLowerCase()] || raw;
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

export async function getCompanyLogoDataUrl(companyId, _logoPath) {
  if (!companyId || typeof companyId !== 'string') return '';
  try {
    // Always read the current company logo path at export time. The app's
    // AuthGate company object can remain in memory after a Superuser update.
    const { data: company, error: companyError } = await supabase
      .from('companies')
      .select('logo_path')
      .eq('id', companyId)
      .maybeSingle();
    if (companyError || !company?.logo_path || typeof company.logo_path !== 'string') return '';
    const normalizedPath = company.logo_path.replace(new RegExp('^/+'), '');
    if (normalizedPath.includes('..') || normalizedPath.split('/')[0] !== companyId) return '';
    const { data } = supabase.storage.from('company-logos').getPublicUrl(normalizedPath);
    if (!data?.publicUrl) return '';
    const response = await fetch(data.publicUrl);
    if (!response.ok) return '';
    const blob = await response.blob();
    return await new Promise(resolve => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
      reader.onerror = () => resolve('');
      reader.readAsDataURL(blob);
    });
  } catch {
    return '';
  }
}

export async function downloadReportPdf({companyId,companyName,companyLogoPath='',title,subtitle='',marking='',calculationName='',purchaseRows=[],sections=[],filename='byggkalk-underlag'}) {
  const logoDataUrl=await getCompanyLogoDataUrl(companyId,companyLogoPath);
  const pdf = new jsPDF({orientation:'portrait',unit:'mm',format:'a4'});
  const left=16, right=194, bottom=278;
  let y=18;
  const pageHeader=()=>{
    pdf.setFont('helvetica','bold');pdf.setFontSize(8);pdf.setTextColor(145,35,42);
    pdf.text('BYGGKALK',left,10);
    pdf.setFont('helvetica','normal');pdf.setTextColor(90,90,90);
    pdf.text(String(companyName||'Företag'),logoDataUrl?right-29:right,10,{align:'right'});
    if(logoDataUrl){try{pdf.addImage(logoDataUrl,undefined,right-25,2,25,11,undefined,'FAST');}catch{}}
    pdf.setDrawColor(210,210,210);pdf.line(left,13,right,13);
  };
  const pageFooter=()=>{
    const pages=pdf.getNumberOfPages();
    for(let i=1;i<=pages;i++){pdf.setPage(i);pdf.setFont('helvetica','normal');pdf.setFontSize(8);pdf.setTextColor(120,120,120);pdf.text('Skapat '+new Date().toLocaleDateString('sv-SE')+' · '+companyName, left, 288);pdf.text(i+' / '+pages,right-17,288,{align:'right'});}
    addByggKalkPdfFooter(pdf);
  };
  pageHeader();
  pdf.setFont('helvetica','bold');pdf.setFontSize(18);pdf.setTextColor(25,25,25);
  const titleLines=pdf.splitTextToSize(String(title||'ByggKalk-underlag'),right-left);
  pdf.text(titleLines,left,y);y+=titleLines.length*8+2;
  if(subtitle){pdf.setFont('helvetica','normal');pdf.setFontSize(10);pdf.setTextColor(80,80,80);const lines=pdf.splitTextToSize(String(subtitle),right-left);pdf.text(lines,left,y);y+=lines.length*5+4;}
  const metadataRows=[['Märkning',marking],['Beräkning',calculationName]].filter(([,value])=>String(value||'').trim());
  if(metadataRows.length){
    metadataRows.forEach(([label,value])=>{const lines=pdf.splitTextToSize(String(value),right-left-30);const height=Math.max(1,lines.length)*4.5+2;if(y+height>bottom){pdf.addPage();pageHeader();y=20;}pdf.setFont('helvetica','bold');pdf.setFontSize(9);pdf.setTextColor(70,70,70);pdf.text(label+':',left,y);pdf.setFont('helvetica','normal');pdf.setTextColor(25,25,25);pdf.text(lines,left+30,y);y+=height;});
    y+=2;
  }
  if(purchaseRows.length){
    if(y>bottom-24){pdf.addPage();pageHeader();y=20;}
    pdf.setFillColor(145,35,42);pdf.rect(left,y-5,3,8,'F');
    pdf.setFont('helvetica','bold');pdf.setFontSize(14);pdf.setTextColor(35,35,35);
    pdf.text('INKÖPSLISTA',left+6,y);y+=8;
    const amountX=left+119,detailX=left+132;
    pdf.setFont('helvetica','bold');pdf.setFontSize(8);pdf.setTextColor(90,90,90);
    pdf.text('MATERIAL / ARTIKEL',left,y);pdf.text('ANTAL',amountX,y);pdf.text('LÄNGD / KOMMENTAR',detailX,y);y+=4;
    pdf.setDrawColor(190,190,190);pdf.line(left,y,right,y);y+=2;
    purchaseRows.forEach(([label,value],index)=>{
      const valueText=String(value??'–');
      const separator=valueText.indexOf(' · ');
      const amount=separator>=0?valueText.slice(0,separator):valueText;
      const detail=separator>=0?valueText.slice(separator+3):'';
      const labelLines=pdf.splitTextToSize(String(label),112);
      const amountLines=pdf.splitTextToSize(amount,11);
      const detailLines=pdf.splitTextToSize(detail, right-detailX);
      const height=Math.max(labelLines.length,amountLines.length,detailLines.length)*4.5+4;
      if(y+height>bottom){pdf.addPage();pageHeader();y=20;
        pdf.setFont('helvetica','bold');pdf.setFontSize(8);pdf.setTextColor(90,90,90);
        pdf.text('MATERIAL / ARTIKEL',left,y);pdf.text('ANTAL',amountX,y);pdf.text('LÄNGD / KOMMENTAR',detailX,y);y+=4;
        pdf.setDrawColor(190,190,190);pdf.line(left,y,right,y);y+=2;
      }
      if(index%2===1){pdf.setFillColor(248,248,248);pdf.rect(left,y-1,right-left,height,'F');}
      pdf.setFont('helvetica','bold');pdf.setFontSize(9);pdf.setTextColor(35,35,35);pdf.text(labelLines,left,y+3);
      pdf.setFont('helvetica','bold');pdf.setTextColor(145,35,42);pdf.text(amountLines,amountX,y+3);
      pdf.setFont('helvetica','normal');pdf.setTextColor(75,75,75);pdf.text(detailLines,detailX,y+3);
      pdf.setDrawColor(232,232,232);pdf.line(left,y+height-1,right,y+height-1);y+=height;
    });
    y+=7;
  }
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

export async function downloadSavedCalculationsPdf({companyId,companyName,companyLogoPath='',saved=[]}) {
  const sections=saved.map(item=>({
    title:String(item.toolName||'Beräkning'),
    rows:[
      ...(item.projectName?[['Märkning',item.projectName]]:[]),
      ['Beräkning',String(item.title||item.toolName||'Beräkning')],
      ['Sparad',new Date(item.createdAt).toLocaleString('sv-SE')],
      ...flatten(item.data||{}).map(([label,value])=>['Indata / '+label,value]),
      ...flatten(item.result||{}).map(([label,value])=>['Resultat / '+label,value])
    ]
  }));
  return downloadReportPdf({companyId,companyName,companyLogoPath,title:'Sparade beräkningar',subtitle:'Företagets gemensamma beräkningsarkiv',sections,filename:'byggkalk-sparade-berakningar'});
}
