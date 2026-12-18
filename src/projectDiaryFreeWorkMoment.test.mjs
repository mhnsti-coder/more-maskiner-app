import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('./ProjectDiary.jsx', import.meta.url), 'utf8');

test('Dagboken uses a free-text work moment independent of saved calculations', () => {
  assert.match(source, /<span>Arbetsmoment \(valfritt\)<\/span><input type="text"/);
  assert.match(source, /value=\{form\.work_moment_name\}/);
  assert.match(source, /placeholder="Ex\. Rivning av tak"/);
  assert.match(source, /work_moment_id:null,work_moment_name:form\.work_moment_name\.trim\(\)/);
  assert.doesNotMatch(source, /build_saved_calculations|buildProjectWorkMoments|selectedWorkMoments/);
});

test('Dagboken keeps the work-moment text in the existing overview and PDF output', () => {
  assert.match(source, /item\.work_moment_name\|\|'Ej valt arbetsmoment'/);
  assert.match(source, /workMoment:\[item\.work_moment_name,item\.comment\]/);
});
