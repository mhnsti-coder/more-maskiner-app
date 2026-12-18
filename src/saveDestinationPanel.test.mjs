import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const diary = readFileSync(new URL('./ProjectDiary.jsx', import.meta.url), 'utf8');
const panel = readFileSync(new URL('./SaveDestinationPanel.jsx', import.meta.url), 'utf8');
const sources = ['main.jsx','FenceCladdingCalculator.jsx','TimeEstimateCalculator.jsx','OpeningsSurvey.jsx']
  .map(file => readFileSync(new URL('./'+file, import.meta.url), 'utf8'));

test('shared save panel keeps standalone, existing-project and PDF destinations only', () => {
  assert.match(panel, /Spara beräkning/);
  assert.match(panel, /Spara till projekt/);
  assert.match(panel, /Visa PDF/);
  assert.match(panel, /onSaveCalculation/);
  assert.match(panel, /onSaveToProject/);
  assert.doesNotMatch(panel, /Skapa nytt projekt|onCreateProject|newProject|ProjectCreationFields/);
});

test('calculation flows do not create projects and retain existing-project selection', () => {
  for (const source of sources) {
    assert.match(source, /SaveDestinationPanel/);
    assert.doesNotMatch(source, /createProjectAndSave|newProject/);
    if (source !== sources[0]) assert.doesNotMatch(source, /onCreateProject/);
  }
  assert.match(sources[0], /const setSavedProject=/);
  for (const source of sources.slice(1)) assert.match(source, /onSaveToProject/);
});

test('standalone calculations remain saved separately from project-bound records', () => {
  const main = sources[0], fence = sources[1], timeEstimate = sources[2], openings = sources[3];
  assert.match(main, /Beräkningen är sparad i Sparade beräkningar/);
  assert.match(main, /setSaved\(rows=>\[entry,\.\.\.rows\.filter\(item=>item\.id!==row\.id\)\]\)/);
  assert.match(fence, /setRecordId\(''\)/);
  assert.match(timeEstimate, /setLines\(\[\]\)/);
  assert.match(timeEstimate, /setRecordId\(''\)/);
  assert.match(openings, /const resetAfterSave=/);
  assert.match(openings, /setSurvey\(blank\(\)\)/);
});

test('marking is not part of the shared calculation save panel', () => {
  assert.doesNotMatch(panel, /Märkning|onMarkingChange|marking/);
});

test('project destination is shown before calculation name and hides standalone save when selected', () => {
  const projectPosition = panel.indexOf('Spara till projekt');
  const namePosition = panel.indexOf('Namn på beräkningen');
  assert.ok(projectPosition >= 0 && namePosition > projectPosition);
  assert.match(panel, /projectId\s*\?\s*\([\s\S]*?onClick=\{onSaveToProject\}[\s\S]*?\)\s*:\s*\([\s\S]*?onClick=\{onSaveCalculation\}/);
  assert.match(panel, /onClick=\{onSaveToProject\}/);
});

test('Diary work moment is optional in the form and save handler', () => {
  assert.doesNotMatch(diary, /required=\{!editing\}/);
  assert.doesNotMatch(diary, /if\(!form\.work_moment_id\)/);
  assert.match(diary, /work_moment_id:null/);
});
