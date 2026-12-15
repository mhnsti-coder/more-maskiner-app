import test from 'node:test';
import assert from 'node:assert/strict';
import { TIME_ESTIMATE_DATA } from './timeEstimateData.js';
import { calculateTimeEstimate, getTimeEstimateSpecialType, formatTimeHoursAndMinutes, parseOwnTime } from './timeEstimateEngine.js';

const find = (art, point) => TIME_ESTIMATE_DATA.items.find(item => item.workArt === art && item.point === point);
const row = (art, point, values = {}) => ({ itemId: find(art, point).id, quantity: '10', ownTime: '', ...values });

test('imports all 979 catalog items, 10 untimed cases and 256 verified conditions', () => {
  assert.equal(TIME_ESTIMATE_DATA.items.length, 979);
  assert.equal(TIME_ESTIMATE_DATA.unscheduled.length, 10);
  assert.equal(TIME_ESTIMATE_DATA.conditions.length, 256);
});

test('effective total uses own time when present and reference time otherwise', () => {
  const result = calculateTimeEstimate([
    row(24,'001',{quantity:'10',ownTime:'1.5'}),
    row(24,'002',{quantity:'10'}),
  ]);
  assert.equal(result.lines[0].referenceHours, 1.1);
  assert.equal(result.lines[0].ownHours, 1.5);
  assert.equal(result.lines[1].ownHours, null);
  assert.equal(result.totalEstimatedHours, 1.5 + result.lines[1].referenceHours);
});

test('accepts hours:minutes for own time and preserves decimal legacy values', () => {\n  assert.equal(parseOwnTime('0:30'), 0.5);\n  assert.equal(parseOwnTime('1:15'), 1.25);\n  assert.equal(parseOwnTime('2:05'), 2 + 5 / 60);\n  assert.equal(parseOwnTime('1,5'), 1.5);\n  assert.equal(calculateTimeEstimate([row(24,'001',{quantity:'10',ownTime:'0:30'})]).totalEstimatedHours, 0.5);\n});\n\ntest('formats estimated time in hours and minutes', () => {
  assert.equal(formatTimeHoursAndMinutes(4.04), '4 tim 2 min');
  assert.equal(formatTimeHoursAndMinutes(1.5), '1 tim 30 min');
});

test('reference and own time remain independent and own time is never copied', () => {
  const result = calculateTimeEstimate([row(24,'001',{quantity:'10',ownTime:'14'})]);
  assert.equal(result.lines[0].referenceHours, 1.1);
  assert.equal(result.lines[0].ownHours, 14);
  assert.equal(result.totalReferenceHours, 1.1);
  assert.equal(result.totalOwnHours, 14);
});

test('renovation adds 9 percent only to eligible measured time', () => {
  const eligible = calculateTimeEstimate([row(24,'001',{quantity:'10',isRenovation:true})]);
  const excluded = calculateTimeEstimate([row(10,'001',{quantity:'10',isRenovation:true})]);
  assert.equal(eligible.totalReferenceHours, 1.199);
  assert.equal(excluded.totalReferenceHours, 4);
});

test('height addition counts commenced metres and lift starts at five metres', () => {
  const item = find(23,'501');
  assert.equal(getTimeEstimateSpecialType(item), 'height-addition');
  const normal = calculateTimeEstimate([{itemId:item.id,quantity:'100',workHeight:'4.1'}]);
  const lift = calculateTimeEstimate([{itemId:item.id,quantity:'100',workHeight:'6.1',heightFromLift:true}]);
  assert.equal(normal.totalReferenceHours, 2);
  assert.equal(lift.totalReferenceHours, 2);
});

test('concrete method factors are applied to relevant cubic-metre items only', () => {
  const item = find(18,'002');
  const pending = calculateTimeEstimate([{itemId:item.id,quantity:'10'}]);
  const pump = calculateTimeEstimate([{itemId:item.id,quantity:'10',concreteMethod:'pumpVertical'}]);
  assert.equal(pending.lines[0].referenceHours, null);
  assert.equal(pump.totalReferenceHours, 2.805);
});

test('42 repair rows use treated share of whole area; over 75 percent switches to 18:602/603', () => {
  const normal = calculateTimeEstimate([row(42,'303',{quantity:'50',treatedPercent:'20'})]);
  const switched = calculateTimeEstimate([row(42,'305',{quantity:'50',treatedPercent:'80'})]);
  assert.equal(normal.totalReferenceHours, 9);
  assert.equal(switched.totalReferenceHours, 4);
});

test('36:110 uses actual eligible passages and area, and excludes non-eligible lift types', () => {
  const item = find(36,'110');
  const valid = calculateTimeEstimate([{itemId:item.id,quantity:'100',workHeight:'4',passages:'2',wallType:'101'}]);
  const excluded = calculateTimeEstimate([{itemId:item.id,quantity:'100',workHeight:'4',passages:'2',liftEligible:false}]);
  assert.equal(valid.totalReferenceHours, 2);
  assert.equal(excluded.totalReferenceHours, 0);
});

test('pre-cut and large window replacement reductions apply only when explicitly selected', () => {
  const precut = calculateTimeEstimate([row(24,'038',{quantity:'10',preCut:true})]);
  const window = calculateTimeEstimate([row(50,'101',{quantity:'100',isMainWindowReplacement:true,windowContractCount:'1001'})]);
  assert.equal(precut.totalReferenceHours, 2.47);
  assert.equal(window.totalReferenceHours, 123.5);
});

test('work type 51 point 101 calculates six percent of eligible reference hours', () => {
  const items = TIME_ESTIMATE_DATA.items.filter(item => item.workArt === 51 && item.point === '101');
  const common = {itemId:items[0].id,quantity:''};
  const result = calculateTimeEstimate([row(24,'001',{quantity:'10'}),common]);
  assert.equal(result.totalReferenceHours, 1.166);
});

test('untimed and custom lines have no reference time but remain in own-time total', () => {
  const missing = TIME_ESTIMATE_DATA.unscheduled[0];
  const result = calculateTimeEstimate([
    {itemId:missing.id,quantity:'',ownTime:'3'},
    {custom:true,description:'Eget arbete',unit:'tim',quantity:'',ownTime:'2'}
  ]);
  assert.equal(result.totalReferenceHours, 0);
  assert.equal(result.totalOwnHours, 5);
  assert.equal(result.missingReferenceCount, 2);
});


test('manual reference-rate adjustment changes only the calculated reference result and preserves source rate', () => {
  const item = find(23,'410');
  const result = calculateTimeEstimate([{itemId:item.id,quantity:'10',referenceRateOverride:'0.8',ownTime:'12'}]);
  assert.equal(result.lines[0].referenceHours, 8);
  assert.equal(result.lines[0].referenceRate, 0.8);
  assert.equal(result.lines[0].sourceReferenceRate, 0.64);
  assert.equal(result.lines[0].ownHours, 12);
  assert.equal(result.totalOwnHours, 12);
});
