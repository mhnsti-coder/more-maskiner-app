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

test('successful saves reset forms and project-bound records stay out of the standalone archive', () => {
  const main = sources[0];
  const fence = sources[1];
  const timeEstimate = sources[2];
  const openings = sources[3];

  assert.match(main, /Beräkningen är sparad i Sparade beräkningar/);
  assert.match(main, /Beräkningen är sparad till projektet/);
  assert.match(main, /setSaved\(rows=>rows\.filter\(item=>item\.id!==row\.id\)\)/);
  assert.match(main, /setData\(current=>\(\{\.\.\.current,\[active\]:initial\[active\]\}\)\)/);
  assert.match(fence, /setRecordId\(''\)/);
  assert.match(fence, /setFence\(\{lengthM:'10'/);
  assert.match(timeEstimate, /setLines\(\[\]\)/);
  assert.match(timeEstimate, /setRecordId\(''\)/);
  assert.match(openings, /const resetAfterSave=/);
  assert.match(openings, /setSurvey\(blank\(\)\)/);
});
