import test from 'node:test';
import assert from 'node:assert/strict';
import { TIME_ESTIMATE_DATA } from './timeEstimateData.js';
import { calculateTimeEstimate } from './timeEstimateEngine.js';
import { buildProjectWorkMoments, buildProjectWorkTimeSummary } from './projectDiaryWorkMoments.js';

test('project work moments are sourced only from saved project time estimates and deduplicated', () => {
  const item = TIME_ESTIMATE_DATA.items[0];
  const line = { id: 'line-1', itemId: item.id, quantity: '1', ownTime: '1' };
  const result = calculateTimeEstimate([line]);
  const calculations = [
    { id: 'estimate-1', project_id: 'project-1', calculation_type: 'time_estimate', input_values: { lines: [line] }, result_values: result },
    { id: 'estimate-2', project_id: 'project-1', calculation_type: 'time_estimate', input_values: { lines: [line] }, result_values: result },
    { id: 'estimate-other', project_id: 'project-2', calculation_type: 'time_estimate', input_values: { lines: [line] }, result_values: result },
    { id: 'material-1', project_id: 'project-1', calculation_type: 'material', input_values: {}, result_values: {} },
  ];
  const moments = buildProjectWorkMoments(calculations.filter(item => item.project_id === 'project-1'));
  assert.equal(moments.length, 1);
  assert.equal(moments[0].label, result.lines[0].activity);
  assert.ok(moments[0].detail);
});

test('project work time summary totals by person, moment, and project', () => {
  const summary = buildProjectWorkTimeSummary([
    { user_id: 'u1', full_name: 'Anna', work_moment_id: 'm1', work_moment_name: 'Montering', total_hours: 2.5 },
    { user_id: 'u1', full_name: 'Anna', work_moment_id: 'm2', work_moment_name: 'Rivning', total_hours: 1.5 },
    { user_id: 'u2', full_name: 'Bo', work_moment_id: 'm1', work_moment_name: 'Montering', total_hours: 3 },
  ]);
  assert.equal(summary.totalHours, 7);
  assert.equal(summary.people.length, 2);
  assert.equal(summary.people[0].totalHours, 4);
  assert.equal(summary.moments.find(item => item.id === 'm1').hours, 5.5);
});
