import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCompanyInsightTimeEstimate, formatCompanyInsightHours } from './companyInsightTimeEstimate.js';

test('company insight presents saved time estimate lines without exposing technical identifiers', () => {
  const summary = buildCompanyInsightTimeEstimate({
    title: 'Tidsuppskattning',
    lines: [{
      id: '67601942-3fb5-4b36-a227-58d77b4a0888',
      itemId: '23-23:4-402',
      quantity: '25',
      unit: 'm²',
      referenceRateOverride: '0.06',
      ownTime: '40',
      custom: false,
    }],
  }, {});
  assert.equal(summary.lines.length, 1);
  assert.equal(summary.lines[0].quantity, '25 m²');
  assert.equal(summary.lines[0].ownHours, 40);
  assert.equal(summary.lines[0].referenceHours, 1.5);
  assert.equal(summary.ownTotal, 40);
  assert.equal(summary.referenceTotal, 1.5);
  assert.equal(JSON.stringify(summary).includes('67601942-3fb5-4b36-a227-58d77b4a0888'), false);
});

test('company insight supports custom work items and missing reference time', () => {
  const summary = buildCompanyInsightTimeEstimate({
    lines: [{ id: 'private-id', custom: true, description: 'Eget arbete', quantity: '3', unit: 'm', ownTime: '2.5' }],
  }, {});
  assert.equal(summary.lines[0].activity, 'Eget arbete');
  assert.equal(summary.lines[0].quantity, '3 m');
  assert.equal(summary.lines[0].referenceHours, null);
  assert.equal(summary.lines[0].ownHours, 2.5);
  assert.equal(summary.missingReferenceCount, 1);
  assert.equal(formatCompanyInsightHours(2.5), '2 tim 30 min');
});
