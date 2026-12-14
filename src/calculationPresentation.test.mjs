import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCalculationPresentation } from './calculationPresentation.js';

test('presentation retains dimensions, quantities and nested calculation rows',()=>{
 const sections=buildCalculationPresentation(
  {group:'ohyvlat',item:'45x95',area:'24',length:'4.8',waste:'10',surfaces:[{label:'Gavel',length:'6',height:'3'}]},
  {excelLpm:42,recommendedBoards:10,boardLengthM:4.8,rows:[{label:'Vägg 1',areaM2:18,excelPieces:4}]}
 );
 const all=sections.flatMap(section=>section.rows);
 assert.ok(all.some(([label,value])=>label.includes('Materialgrupp')&&value==='Ohyvlat virke'));
 assert.ok(all.some(([label,value])=>label.includes('Dimension / material')&&value==='45x95'));
 assert.ok(all.some(([label,value])=>label.includes('Rekommenderat antal brädor')&&value==='10 st'));
 assert.ok(all.some(([label,value])=>label.includes('Längd per del')&&value==='4,8 m'));
 assert.ok(all.some(([label,value])=>label.includes('Vägg 1')&&value==='18 m²'));
});

test('presentation excludes internal identifiers and image payloads',()=>{
 const sections=buildCalculationPresentation(
  {id:'abc',user_id:'u1',survey:{facades:[{id:'f1',label:'Framsida',photo:'data:image/jpeg;base64,secret',objects:[{id:'o1',kind:'window',width:'10',height:'12'}]}]}},
  {id:'result-id',count:1}
 );
 const text=JSON.stringify(sections);
 assert.equal(text.includes('secret'),false);
 assert.equal(text.includes('result-id'),false);
 assert.equal(text.includes('o1'),false);
 assert.ok(text.includes('Framsida'));
 assert.ok(text.includes('Fönster'));
});
