import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TIME_ESTIMATE_DATA } from './timeEstimateData.js';

const home = readFileSync(new URL('./HomeScreen.jsx', import.meta.url), 'utf8');
const main = readFileSync(new URL('./main.jsx', import.meta.url), 'utf8');
const projects = readFileSync(new URL('./ProjectsWorkspace.jsx', import.meta.url), 'utf8');
const pdf = readFileSync(new URL('./pdfExport.js', import.meta.url), 'utf8');

test('Tidsuppskattning is its own home card directly after Project archive', () => {
  const project = home.indexOf('onClick={onProjects}');
  const estimate = home.indexOf('onClick={()=>onOpen(\'time-estimate\')}');
  const saved = home.indexOf('onClick={onSaved}');
  assert.ok(project >= 0 && estimate > project && saved > estimate);
  assert.match(home.slice(project, estimate), /Projektarkiv/);
  assert.match(home.slice(estimate, saved), /Tidsuppskattning/);
});

test('Tidsuppskattning has a dedicated route and project-archive edit flow', () => {
  assert.match(main, /<TimeEstimateCalculator/);
  assert.match(main, /item\.calculation_type==='time_estimate'/);
  assert.match(main, /setTimeEstimateRecordId\(item\.id\)/);
  assert.match(main, /calculation_type:'time_estimate'/);
  assert.match(projects, /Redigera tidsuppskattning/);
  assert.match(projects, /time_estimate:'Tidsuppskattning'/);
});

test('new PDF export keeps company logo in the header and ByggKalk logo bottom-left', () => {
  assert.match(pdf, /export async function downloadTimeEstimatePdf/);
  assert.match(pdf, /pdf\.addImage\(logoDataUrl/);
  assert.match(pdf, /pdf\.addImage\(BYGGKALK_PDF_MARK, 'JPEG', left, 279/);
});

test('the new catalog includes every work category and all extracted reference rows', () => {
  assert.equal(TIME_ESTIMATE_DATA.items.length, 979);
  assert.equal(TIME_ESTIMATE_DATA.workTypes.length, 17);
});
