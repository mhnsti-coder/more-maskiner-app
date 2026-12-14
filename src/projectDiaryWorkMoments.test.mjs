import test from 'node:test';
import assert from 'node:assert/strict';
import { buildProjectWorkMoments, buildProjectWorkTimeSummary } from './projectDiaryWorkMoments.js';

test('Diary work moments come from saved entries in the selected project archive', () => {
  const calculations = [
    { id: 'archive-1', project_id: 'project-1', title: 'Reglar, stomme & panel', calculation_type: 'wall' },
    { id: 'archive-2', project_id: 'project-1', title: 'Trall', calculation_type: 'trall' },
    { id: 'archive-3', project_id: 'project-1', title: 'Staket', calculation_type: 'fence' },
    { id: 'estimate-1', project_id: 'project-1', title: 'Must not appear', calculation_type: 'time_estimate' },
    { id: 'other-project', project_id: 'project-2', title: 'Other project moment', calculation_type: 'wall' },
    { id: 'untitled', project_id: 'project-1', title: ' ', calculation_type: 'wall' },
  ];
  const moments = buildProjectWorkMoments(calculations.filter(item => item.project_id === 'project-1'));
  assert.deepEqual(moments.map(item => item.label), ['Reglar, stomme & panel', 'Trall', 'Staket']);
  assert.deepEqual(moments.map(item => item.id), ['archive-1', 'archive-2', 'archive-3']);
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

test('missing profile name uses neutral fallback instead of generic employee label', () => {
  const summary = buildProjectWorkTimeSummary([
    { user_id: 'u1', full_name: '', work_moment_id: 'm1', work_moment_name: 'Trall', total_hours: 1 },
  ]);
  assert.equal(summary.people[0].name, 'Användare');
});
