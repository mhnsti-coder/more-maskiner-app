export const MATERIAL_TABLES={ohyvlat:[[50,20],[63,15.87],[75,13.33],[100,10],[115,8.7],[125,8],[150,6.67],[175,5.71],[200,5],[225,4.44]],hyvlat:[[45,22.22],[58,17.24],[70,14.29],[95,10.53],[110,9.09],[120,8.33],[145,6.9],[170,5.88],[195,5.13],[220,4.55]],spontat:[[60,16.67],[85,11.76],[110,9.09],[135,7.41],[160,6.25]],panel:[['43 mm',26.3],['65 mm',17.85],['69 mm',16.66],['95 mm',11.36],['120 mm',9.09],['128 mm',7.81],['145 mm',7.4]],reglarCc:[[200,5],[300,3.33],[400,2.5],[450,2.22],[500,2],[600,1.67],[800,1.25],[1000,1],[1200,.83]],massivtTragolv:[['15 x 112',8.93],['20 x 136',7.35],['20 x 130',7.7],['20 x 150',6.7],['20 x 160',6.3],['20 x 180',5.6],['25 x 175',5.8],['27 x 136',7.35],['27 x 158',6.33]],golvskruv:[['15 x 112 mm',15],['20 x 136 mm',13],['27 x 136 mm',13],['27 x 158 mm',11],['30 x 180 mm',10]],skruvPerM2:[['Trallskruv',35],['Gipsskruv',20]],markdistanser:[['Markdistans',4]],skivor:[['1200 x 2400',2.88],['900 x 2400',2.16],['600 x 2400',1.44]],puts:[['Putsbruk',1]],skalblock:[['Skalblock 200',8]],lattklinker:[['Lättklinkerblock',8]],isolerblock:[['Isolerblock',8]],ergotherm:[['Ergotherm',8]],lattbetong:[['Lättbetong',8]],betonghalsten:[['Betonghålsten',8]],tegel:[['Tegel',48]],glasbetong:[['Glasbetong',6]]};
export const BLOCK_TABLES={}; export const ROOF_TYPES={Betong:{tilesPerM2:9,tilesPerPallet:240,ridgePerM:2.8},Tegel:{tilesPerM2:11,tilesPerPallet:288,ridgePerM:3.5},'1-kupigt':{tilesPerM2:13.3,tilesPerPallet:288,ridgePerM:3.5}}; export const TRALL_LENGTHS_M=[5.4,4.8,4.2,3.6,3]; export const TRALL_SCREW=[{dimension:'22x95',screwsPerM2:50,ccMm:400,packCount:6000},{dimension:'28x120',screwsPerM2:32,ccMm:600,packCount:3840},{dimension:'34x145',screwsPerM2:28,ccMm:600,packCount:3360}]; export const STANDARD_STOCK_LENGTHS_M=[3,3.6,4.2,4.8,5.4,6]; export const ROOF_STOCK_LENGTHS_M=STANDARD_STOCK_LENGTHS_M;
const n=v=>{const x=Number(String(v??'').replace(',','.'));if(!Number.isFinite(x)||x<0)throw Error('Ange giltiga positiva mått.');return x;};
export function calculateMaterialFromWorkbook({group,row,areaM2,boardLengthM=4.8,wastePercent=0}){
 if(!Array.isArray(row)||row.length<2)throw new Error('Välj en materialrad.');
 const area=n(areaM2),rate=n(row[1]),w=n(wastePercent),withWaste=v=>v*(1+w/100);
 const boardGroups=['ohyvlat','hyvlat','spontat','panel','reglarCc'];
 if(boardGroups.includes(group)){const len=n(boardLengthM),excelLpm=area*rate,excelBoards=Math.ceil(excelLpm/len),recommendedLpm=withWaste(excelLpm);return {kind:'boards',excelLpm,excelBoards,boardLengthM:len,recommendedLpm,recommendedBoards:Math.ceil(recommendedLpm/len),wastePercent:w};}
 if(group==='massivtTragolv'){const excelLpm=area*rate;return {kind:'linear',excelLpm,recommendedLpm:withWaste(excelLpm),wastePercent:w};}
 if(group==='skivor'){const coverageM2=rate,excelSheets=Math.ceil(area/coverageM2);return {kind:'sheets',coverageM2,excelSheets,recommendedSheets:Math.ceil(withWaste(area)/coverageM2),wastePercent:w};}
 if(group==='skalblock'){const excelBlocks=area*rate;return {kind:'skalblock',excelBlocks,recommendedBlocks:Math.ceil(withWaste(excelBlocks)),concreteLitres:area*Number(row[2]||0),verticalRebarLpm:area*Number(row[3]||0),horizontalRebarLpm:area*Number(row[4]||0),wastePercent:w};}
 if(BLOCK_TABLES[group]){const excelBlocks=area*rate;return {kind:'blocks',excelBlocks,recommendedBlocks:Math.ceil(withWaste(excelBlocks)),mortarKg:area*Number(row[2]||0),jointType:row[3],wastePercent:w};}
 if(group==='puts'){const excelKg=area*rate;return {kind:'weight',excelKg,recommendedKg:withWaste(excelKg),wastePercent:w};}
 const excelQuantity=area*rate;
 return {kind:'count',excelQuantity,recommendedCount:Math.ceil(withWaste(excelQuantity)),wastePercent:w};
}
export function calculateVirkesSurfaces({group,surfaces,stockLengthM=3,wastePercent=0}){const stock=n(stockLengthM),w=n(wastePercent),rows=surfaces.map(s=>{const l=n(s.lengthM),h=n(s.heightM),area=l*h*(s.isGable?.5:1),rate=Number((MATERIAL_TABLES[group]||[]).find(r=>String(r[0])===String(s.selection))?.[1]||0),excelLpm=area*rate,pieces=excelLpm/stock;return {...s,areaM2:area,ratePerM2:rate,excelLpm,excelPieces:pieces,excelWithWaste:pieces*(1+w/100),standingStudCount:group==='reglarCc'?Math.ceil(l/(n(s.selection)/1000)-1e-9)+1:0};});const totalAreaM2=rows.reduce((a,r)=>a+r.areaM2,0),totalExcelLpm=rows.reduce((a,r)=>a+r.excelLpm,0),totalExcelPieces=totalExcelLpm/stock;return {group,rows,totalAreaM2,totalExcelLpm,totalExcelPieces,totalExcelWithWaste:totalExcelPieces*(1+w/100),recommendedPurchaseCount:Math.ceil(totalExcelPieces*(1+w/100)),stockLengthM:stock,wastePercent:w,totalStandingStuds:rows.reduce((a,r)=>a+r.standingStudCount,0),sourceRule:'Yta × åtgång per m²'};}
export function calculateRoof({roofType='Betong',ridgeLengthM,eaveToRidgeM,knownAreaM2,battenLengthM=4.8,strappingLengthM=3.6,looseRoofingLengthM=4.8,roofBoardLengthM=3.6}){
 const type=ROOF_TYPES[roofType];if(!type)throw new Error('Välj en giltig takpannetyp.');
 const hasArea=knownAreaM2!==undefined&&knownAreaM2!==null&&knownAreaM2!=='';
 const area=hasArea?n(knownAreaM2):n(ridgeLengthM)*n(eaveToRidgeM)*2;
 const ridge=ridgeLengthM!==undefined&&ridgeLengthM!==null&&ridgeLengthM!==''?n(ridgeLengthM):null;
 const tileCount=Math.ceil(area*type.tilesPerM2),palletExact=tileCount/type.tilesPerPallet,ridgeCount=ridge===null?null:Math.ceil(ridge*type.ridgePerM);
 const strappingLpm=area*1.67,battenLpm=area*3,looseLpm=Math.ceil(area*11.7);
 const coverageMap={3.6:1.944,4.2:2.268,4.8:2.592,5.4:2.916},coverage=coverageMap[n(roofBoardLengthM)];
 if(!coverage)throw new Error('Råspontlucka ska vara 3,6, 4,2, 4,8 eller 5,4 m.');
 const pieces=(total,length)=>Math.ceil(total/n(length));
 return {areaM2:area,tilesPerM2:type.tilesPerM2,tileCount,palletsExact:palletExact,excelPalletsRounded1:Math.ceil(palletExact*10-1e-9)/10,purchasePallets:Math.ceil(palletExact),ridgeCount,strapping:{totalLpm:strappingLpm,pieces:pieces(strappingLpm,strappingLengthM),pieceLengthM:strappingLengthM},batten:{totalLpm:battenLpm,pieces:pieces(battenLpm,battenLengthM),pieceLengthM:battenLengthM},looseRoofing:{totalLpm:looseLpm,pieces:pieces(looseLpm,looseRoofingLengthM),pieceLengthM:looseRoofingLengthM},roofingBoards:{pieceLengthM:roofBoardLengthM,pieces:Math.ceil(area/coverage),coverageM2PerPiece:coverage}};
}
export function calculateTrall({widthMm,longSideM,shortSideM,areaM2,ccM=.6,screwDimension='28x120'}){
 const width=n(widthMm),long=n(longSideM),short=n(shortSideM),area=areaM2===undefined||areaM2===null||areaM2===''?long*short:n(areaM2);
 const boardsPerM=Math.ceil((1000/width)*100-1e-9)/100;
 const rowsByLength=TRALL_LENGTHS_M.map(length=>{const runs=Math.ceil((long/length)*10-1e-9)/10,perCover=Math.ceil(runs*boardsPerM),boardCount=Math.ceil(perCover*short),totalLpm=Math.ceil(boardCount*length);return {boardLengthM:length,runs,boardsPerCoveringMeter:perCover,boardCount,totalLpm};});
 const cc=n(ccM);if(cc<=0)throw new Error('c/c-avstånd måste vara större än noll.');
 const joists=Math.ceil(long/cc+1),screw=TRALL_SCREW.find(x=>x.dimension===screwDimension);if(!screw)throw new Error('Välj en giltig trallskruvsdimension.');
 return {areaM2:area,areaFromDimensionsM2:long*short,areaMismatch:Math.abs(area-long*short)>.01,boardsPerM,rowsByLength,joists,excelScrews:area*screw.screwsPerM2,recommendedScrews:Math.ceil(area*screw.screwsPerM2),screwDimension,screwsPerM2:screw.screwsPerM2};
}
export function calculateRevealAndTrim({widthDm,heightDm,count,trimWidthMm=95,kind='window'}){
 const width=n(widthDm),height=n(heightDm),quantity=n(count),trimWidth=n(trimWidthMm);
 if(![95,120].includes(trimWidth))throw new Error('Foderbredd ska vara 95 eller 120 mm.');
 let totalDm,allowance;
 if(kind==='window'){totalDm=(2*width+2*height)*quantity;allowance=trimWidth===95?.46:.54;}
 else if(kind==='door'){totalDm=(width+2*height)*quantity;allowance=trimWidth===95?.23:.27;}
 else throw new Error('Typ ska vara window eller door.');
 const revealLpm=totalDm/10;
 return {totalDm,revealLpm,excelTrimLpm:revealLpm+allowance,recommendedTrimLpm:revealLpm+allowance*quantity,trimAllowanceMPerUnit:allowance};
}
export function calculateRevealAndTrimRows({rows}){
 if(!Array.isArray(rows)||rows.length===0)throw new Error('Lägg till minst en fönster- eller dörrrad.');
 const mapped=rows.map(row=>({...row,...calculateRevealAndTrim({widthDm:row.widthDm,heightDm:row.heightDm,count:row.count,trimWidthMm:row.trimWidthMm||95,kind:row.kind})}));
 return {rows:mapped,revealLpm:mapped.reduce((sum,row)=>sum+row.revealLpm,0),excelTrimLpm:mapped.reduce((sum,row)=>sum+row.excelTrimLpm,0),recommendedTrimLpm:mapped.reduce((sum,row)=>sum+row.recommendedTrimLpm,0)};
}
