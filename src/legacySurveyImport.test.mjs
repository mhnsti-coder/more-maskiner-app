import test from 'node:test';
import assert from 'node:assert/strict';
import { legacyDimensionDmToMm, legacyOpeningToProjectOpening, legacySurveyImportPlan, legacyFacadeTag } from './legacySurveyImport.js';

test('legacy decimeter dimensions convert exactly to whole millimeters', () => {
  assert.equal(legacyDimensionDmToMm('12'), 1200);
  assert.equal(legacyDimensionDmToMm('10,5'), 1050);
  assert.equal(legacyDimensionDmToMm('0'), null);
  assert.equal(legacyDimensionDmToMm(''), null);
  assert.equal(legacyDimensionDmToMm('10.005'), null);
});

test('legacy opening mapping retains type, position and notes', () => {
  assert.deepEqual(legacyOpeningToProjectOpening({ kind: 'door', width: '9', height: '21', x: 25.5, y: 80, notes: ' Entré ' }, 3), {
    number: 3, type: 'door', widthMm: 900, heightMm: 2100, x: 25.5, y: 80, notes: 'Entré',
  });
  assert.equal(legacyOpeningToProjectOpening({ width: '', height: '12', x: 10, y: 20 }, 1), null);
});

test('legacy import plan creates stable per-facade identity and retains unmeasured markers for review', () => {
  const plan = legacySurveyImportPlan({ id: 'survey 1', facades: [{ id: 'front', label: 'Framsida', photo: 'data:image/jpeg;base64,abc', objects: [{ id: 'a', width: '12', height: '14', x: 10, y: 20 }, { id: 'b', width: '', height: '', x: 30, y: 40 }] }] });
  assert.equal(plan[0].tag, legacyFacadeTag('survey 1', 'front'));
  assert.equal(plan[0].photo, 'data:image/jpeg;base64,abc');
  assert.equal(plan[0].openings[0].value.widthMm, 1200);
  assert.equal(plan[0].openings[1].value, null);
});
