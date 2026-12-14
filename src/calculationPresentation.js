const LABELS = {
  group:'Materialgrupp', item:'Dimension / material', area:'Yta', areaM2:'Yta', waste:'Spillpåslag', wastePercent:'Spillpåslag',
  length:'Längd per styck', stock:'Vald inköpslängd', stockLengthM:'Inköpslängd', boardLengthM:'Brädlängd',
  type:'Typ', mode:'Beräkningssätt', ridge:'Nocklängd', ridgeLengthM:'Nocklängd', slope:'Takfot till nock',
  batten:'Bärläkt', strapping:'Ströläkt', loose:'Råspont', board:'Råspontlucka',
  long:'Långsida', short:'Kortsida', dimension:'Dimension', ccMm:'Centrumavstånd', screwDimension:'Skruvdimension',
  width:'Bredd', height:'Höjd', widthDm:'Bredd', heightDm:'Höjd', widthMm:'Bredd', heightMm:'Höjd',
  trimWidth:'Foderbredd', trimWidthMm:'Foderbredd', count:'Antal', quantity:'Mängd', selection:'Vald dimension / c/c',
  lengthM:'Längd', wallLengthM:'Vägglängd', wallHeightM:'Vägghöjd', gable:'Gavelspets', hasSyll:'Syll',
  hasHammarband:'Hammarband', hasBarlina:'Bärlina', surfaces:'Ytor', additionalTimber:'Kompletterande virke',
  totalAreaM2:'Total yta', totalArea:'Total yta', totalLpm:'Total löpmeter', totalPieces:'Totalt antal delar',
  totalExcelLpm:'Beräknad löpmeter', excelLpm:'Löpmeter enligt grundberäkning', theoreticalLpm:'Teoretisk löpmeter',
  totalExcelPieces:'Antal längder enligt grundberäkning', excelPieces:'Antal längder enligt grundberäkning',
  excelWithWaste:'Antal inklusive spill', totalExcelWithWaste:'Antal inklusive spill',
  recommendedPurchaseCount:'Rekommenderat antal inköpslängder', recommendedPieces:'Rekommenderat antal längder',
  recommendedBoards:'Rekommenderat antal brädor', recommendedLpm:'Rekommenderad löpmeter',
  recommendedSheets:'Rekommenderat antal skivor', recommendedBlocks:'Rekommenderat antal block',
  recommendedKg:'Rekommenderad vikt', recommendedCount:'Rekommenderat antal', recommendedScrews:'Rekommenderat antal skruv',
  tileCount:'Antal takpannor', purchasePallets:'Hela pallar att köpa', ridgeCount:'Antal nockpannor',
  joists:'Antal bjälkar', rowCount:'Antal brädrader', reusedPieces:'Återanvända spillbitar',
  revealLpm:'Smygens längd', excelTrimLpm:'Foder enligt grundberäkning', recommendedTrimLpm:'Rekommenderad fodermängd',
  boardCount:'Antal brädor', standingStudCount:'Antal stående reglar', totalStandingStuds:'Totalt antal stående reglar',
  pieces:'Antal delar', pieceLengthM:'Längd per del', totalPurchaseCount:'Totalt inköpsantal',
  wasteLpm:'Spill i löpmeter', wasteAmount:'Spillmängd', withWaste:'Mängd inklusive spill',
  theoretical:'Teoretisk mängd', formula:'Beräkningsprincip', sourceRule:'Beräkningsprincip',
  rows:'Rader', alternatives:'Jämförda standardlängder', layoutRows:'Brädrader och kapning',
  boards:'Brädor', battens:'Lockläkt', structureLpm:'Stomdelar', additionalTimberRows:'Kompletteringar',
  areaFromDimensionsM2:'Yta enligt mått', areaMismatch:'Avvikelse mellan ytor', excelScrews:'Skruv enligt grundberäkning',
  screwsPerM2:'Skruv per m²', coverageM2:'Täckning per skiva', coverageM2PerPiece:'Täckning per del',
  excelSheets:'Antal skivor enligt grundberäkning', excelBlocks:'Antal block enligt grundberäkning',
  excelKg:'Vikt enligt grundberäkning', excelQuantity:'Antal enligt grundberäkning', mortarKg:'Torrbruk',
  concreteLitres:'Betongvolym', verticalRebarLpm:'Vertikal armering', horizontalRebarLpm:'Horisontell armering',
  kind:'Typ', label:'Benämning', name:'Namn', id:'ID', projectName:'Projektnamn', marking:'Märkning',
  customer:'Kund', suppliers:'Leverantörer', article:'Artikel', unitPrice:'Styckpris', freight:'Frakt',
  materialTotal:'Materialkostnad', lineTotal:'Radkostnad', total:'Totalkostnad', differenceFromLowest:'Skillnad mot lägsta pris',
  isLowest:'Lägsta pris', percent:'Procent', amount:'Belopp', difference:'Skillnad', finalAmount:'Slutresultat',
  thickness:'Tjocklek', thicknessMm:'Tjocklek', widthMm:'Bredd', boardWidthMm:'Brädans bredd',
  gapMm:'Mellanrum', battenWidthMm:'Lockläktens bredd', coveredWidthMm:'Täckbredd',
  endAdjustmentMm:'Justering vid ändarna', jointCount:'Antal skarvar', ratePerM2:'Åtgång per m²',
  totalTheoreticalLpm:'Teoretisk total löpmeter', totalExcelWithWaste:'Total mängd inklusive spill',
  purchaseCount:'Inköpsantal', recommendedStockLengths:'Rekommenderat antal inköpslängder',
  stockLength:'Inköpslängd', boardStockLengthM:'Panelbrädans inköpslängd', battenStockLengthM:'Lockläktens inköpslängd',
  trimAllowanceMPerUnit:'Fodertillägg per enhet', windowRows:'Antal fönsterrader', doorRows:'Antal dörrrader',
  totalDm:'Total längd i decimeter', roofType:'Taktyp', tilesPerM2:'Takpannor per m²',
  excelPalletsRounded1:'Pallar enligt grundberäkning', palletExact:'Exakt antal pallar',
  strappingLpm:'Ströläkt, löpmeter', battenLpm:'Bärläkt, löpmeter',
  looseRoofing:'Lös råspont', roofingBoards:'Råspontluckor', totalWithWasteLpm:'Löpmeter inklusive spill',
  purchasedLpm:'Inköpt löpmeter', baseBoards:'Grundantal brädor', baseStudCount:'Grundantal reglar',
  boardGroups:'Brädgrupper', packCount:'Antal förpackningar', lpmPerM2:'Löpmeter per m²',
  referenceHours:'Referenstid', ownHours:'Egen tid', totalReferenceHours:'Total referenstid', totalOwnHours:'Total egen tid'
};
const ENUMS = {
  ohyvlat:'Ohyvlat virke', hyvlat:'Hyvlat virke', spontat:'Spontat virke', panel:'Panel',
  reglarCc:'Reglar c/c', area:'Angiven yta', dimensions:'Mått', boards:'Brädor',
  boardAndBatten:'Panel med lockläkt', fence:'Staket', window:'Fönster', door:'Dörr',
  none:'Inget', loose:'Endast lös råspont', boardsOnly:'Endast råspontluckor', both:'Båda',
  percent:'Procent', decrease:'Minska', increase:'Öka'
};
const SKIP = new Set(['id','uuid','created_at','updated_at','createdAt','updatedAt','user_id','project_id','photo','image','imageUrl','photoData','blob','base64','mimeType']);
const UNIT_KEYS = {
  length:'m', lengthM:'m', lengthDm:'dm', widthDm:'dm', heightDm:'dm', widthMm:'mm', heightMm:'mm', stock:'m', batten:'m', strapping:'m', loose:'m', board:'m', boardStockLengthM:'m', battenStockLengthM:'m',
  wallLengthM:'m', wallHeightM:'m', stockLengthM:'m', boardLengthM:'m', pieceLengthM:'m',
  ridge:'m', ridgeLengthM:'m', slope:'m', area:'m²', areaM2:'m²', totalAreaM2:'m²',
  totalLpm:'löpm', totalExcelLpm:'löpm', excelLpm:'löpm', theoreticalLpm:'löpm',
  recommendedLpm:'löpm', revealLpm:'löpm', excelTrimLpm:'löpm', recommendedTrimLpm:'löpm',
  wastePercent:'%', waste:'%', gapMm:'mm', ccMm:'mm', trimWidthMm:'mm', boardWidthMm:'mm',
  recommendedScrews:'st', recommendedBoards:'st', recommendedSheets:'st', recommendedBlocks:'st', recommendedCount:'st', recommendedPieces:'st', count:'st', pieces:'st', boardCount:'st', joists:'st',
  tileCount:'st', purchasePallets:'pall', totalPieces:'st', totalPurchaseCount:'st'
};
const formatValue = (key,value) => {
  if(value===null||value===undefined||value==='') return '–';
  if(typeof value==='boolean') return value?'Ja':'Nej';
  if(typeof value==='number') {
    const number=new Intl.NumberFormat('sv-SE',{maximumFractionDigits:2}).format(value);
    const unit=UNIT_KEYS[key];
    return unit?number+' '+unit:number;
  }
  if(Array.isArray(value)) return '';
  const raw=String(value);
  if(['item','dimension','selection'].includes(key) && /^(?:\\d+(?:[.,]\\d+)?|\\d+(?:[.,]\\d+)?x\\d+(?:[.,]\\d+)?)$/i.test(raw)) return raw+' mm';
  return ENUMS[raw]||raw;
};
const humanize = key => LABELS[key] || key.replace(/([a-z])([A-Z])/g,'$1 $2').replace(/^./,c=>c.toUpperCase());
const flatten = (value,prefix='',depth=0,rows=[]) => {
  if(depth>6||value===null||value===undefined) return rows;
  if(Array.isArray(value)) {
    value.forEach((item,index)=>{
      const label = item&&typeof item==='object' ? (item.label||item.name||item.selection||item.kind||item.type||('Rad '+(index+1))) : 'Rad '+(index+1);
      flatten(item,prefix?prefix+' / '+label:String(label),depth+1,rows);
    });
  } else if(typeof value==='object') {
    Object.entries(value).forEach(([key,item])=>{
      if(SKIP.has(key)||typeof item==='function') return;
      if(item&&typeof item==='object') flatten(item,prefix?prefix+' / '+humanize(key):humanize(key),depth+1,rows);
      else rows.push([prefix?prefix+' / '+humanize(key):humanize(key),formatValue(key,item)]);
    });
  } else rows.push([prefix||'Uppgift',formatValue('',value)]);
  return rows;
};
export function buildCalculationPresentation(input={},result={}) {
  return [
    {title:'Förutsättningar',rows:flatten(input).filter(([,value])=>value!=='')},
    {title:'Beräkningsresultat',rows:flatten(result).filter(([,value])=>value!=='')}
  ];
}
