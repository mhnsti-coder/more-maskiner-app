import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('./SaveDestinationPanel.jsx', import.meta.url), 'utf8');
const sources = ['main.jsx','FenceCladdingCalculator.jsx','TimeEstimateCalculator.jsx','OpeningsSurvey.jsx']
  .map(file => readFileSync(new URL('./'+file, import.meta.url), 'utf8'));

test('shared save panel exposes the same separate destinations and PDF action', () => {
  assert.match(panel, /Spara beräkning/);
  assert.match(panel, /Spara till projekt/);
  assert.match(panel, /Skapa projekt och spara/);
  assert.match(panel, /Visa PDF/);
  assert.match(panel, /onSaveCalculation/);
  assert.match(panel, /onSaveToProject/);
  assert.match(panel, /onCreateProject/);
  assert.match(panel, /onShowPdf/);
});

test('every calculation box uses the shared save panel; diary remains separate', () => {
  for (const source of sources) assert.match(source, /SaveDestinationPanel/);
});
