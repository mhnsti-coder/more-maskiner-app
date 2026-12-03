import test from 'node:test';
import assert from 'node:assert/strict';
import {MATERIAL_TABLES,calculateMaterialFromWorkbook,calculateVirkesSurfaces,calculateRoof,calculateTrall,calculateRevealAndTrimRows} from './calculationEngine.js';

test('material calculation returns base quantity and separate purchase allowance',()=>{
 const result=calculateMaterialFromWorkbook({group:'ohyvlat',row:MATERIAL_TABLES.ohyvlat[3],areaM2:10,boardLengthM:4.8,wastePercent:10});
 assert.equal(result.excelLpm,100);
 assert.equal(result.excelBoards,21);
 assert.equal(result.recommendedBoards,23);
});
test('wall calculation aggregates several surfaces and counts end studs',()=>{
 const result=calculateVirkesSurfaces({group:'reglarCc',stockLengthM:3,wastePercent:10,surfaces:[{id:'a',label:'Vägg 1',selection:'600',lengthM:4.2,heightM:2.4},{id:'b',label:'Gavel',selection:'600',lengthM:4,heightM:2.5,isGable:true}]});
 assert.equal(result.rows.length,2);
 assert.equal(result.totalStandingStuds,16);
 assert.ok(result.recommendedPurchaseCount>=result.totalExcelPieces);
});
test('roof calculation handles a known area',()=>{
 const result=calculateRoof({roofType:'Betong',knownAreaM2:100});
 assert.equal(result.areaM2,100);
 assert.equal(result.tileCount,900);
});
test('deck calculation reports area and joist quantity',()=>{
 const result=calculateTrall({widthMm:120,longSideM:5,shortSideM:4,ccM:.6});
 assert.equal(result.areaM2,20);
 assert.equal(result.joists,10);
});
test('reveal and trim calculation supports multiple openings',()=>{
 const result=calculateRevealAndTrimRows({rows:[{id:1,label:'Fönster',widthDm:12,heightDm:12,count:2,trimWidthMm:95},{id:2,label:'Dörr',widthDm:10,heightDm:21,count:1,trimWidthMm:95}]});
 assert.equal(result.rows.length,2);
 assert.ok(result.recommendedTrimLpm>result.excelTrimLpm);
});
