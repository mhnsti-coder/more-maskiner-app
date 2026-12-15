import test from 'node:test';
import assert from 'node:assert/strict';
import { buildProjectTimeComparison, formatHoursAndMinutes } from './projectTimeComparison.js';

test('compares saved project estimates with diary hours without changing either source',()=>{
  const result=buildProjectTimeComparison([
    {calculation_type:'time_estimate',result_values:{totalReferenceHours:120,totalOwnHours:145}},
    {calculation_type:'time_estimate',result_values:{totalReferenceHours:10,totalOwnHours:15}},
    {calculation_type:'wall',result_values:{totalReferenceHours:999,totalOwnHours:999}},
  ],[
    {total_hours:80},
    {total_hours:52},
  ]);
  assert.deepEqual(result,{referenceHours:130,ownHours:160,actualHours:132,differenceFromOwnHours:-28,differenceFromReferenceHours:2});
});

test('does not report a comparison when no saved estimate total exists',()=>{
  const result=buildProjectTimeComparison([], [{total_hours:4}]);
  assert.equal(result.actualHours,4);
  assert.equal(result.differenceFromOwnHours,null);
  assert.equal(result.differenceFromReferenceHours,null);
});


test('formats decimal hours as readable hours and minutes',()=>{
  assert.equal(formatHoursAndMinutes(4.04),'4 tim 2 min');
  assert.equal(formatHoursAndMinutes(4),'4 tim 0 min');
  assert.equal(formatHoursAndMinutes(0.5),'0 tim 30 min');
  assert.equal(formatHoursAndMinutes(-1.25),'1 tim 15 min');
});
