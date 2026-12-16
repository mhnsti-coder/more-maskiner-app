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
  assert.match(home.slice(project, estimate), /Våra Projekt/);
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

test('work-item search is global and filters a dedicated work-item selector', () => {
  const component = readFileSync(new URL('./TimeEstimateCalculator.jsx', import.meta.url), 'utf8');
  assert.match(component, /const direct = allItems\.filter/);
  assert.match(component, /Vad ska du bygga\?/);
  assert.match(component, /Välj arbetsmoment/);
  assert.match(component, /visibleItems\.map/);
  assert.doesNotMatch(component, /searchSuggestions/);
  assert.doesNotMatch(component, /te-search-shortcuts/);
  assert.doesNotMatch(component, /te-search-result-main/);
  assert.doesNotMatch(component, /Arbetskategori/);
  assert.doesNotMatch(component, /setWorkArt/);
  assert.match(component, /Inga arbetsmoment hittades/);
  const fence = TIME_ESTIMATE_DATA.items.find(item => item.workArt === 23 && item.point === '410');
  assert.equal(fence.activity.includes('staket eller plank'), true);
  assert.equal(fence.referenceRate, 0.64);
  const trallLink = TIME_ESTIMATE_DATA.conditions.find(item => item.key.includes('24:1') && item.key.includes('104'));
  assert.ok(trallLink?.text.includes('Trallgolv mäts i arbetsart 23 punkt 401–403.'));
});

test('global search renders with an empty query without a removed category state', () => {
  const component = readFileSync(new URL('./TimeEstimateCalculator.jsx', import.meta.url), 'utf8');
  assert.match(component, /if \(!query\) return \[\];/);
  assert.doesNotMatch(component, /categoryItems/);
});


test('adding a work item shows a read-only reference rate and editable own estimated time', () => {
  const component = readFileSync(new URL('./TimeEstimateCalculator.jsx', import.meta.url), 'utf8');
  assert.match(component, /addSelectedItem\(item\.id, true\)/);
  assert.doesNotMatch(component, /Lägg till arbetsmoment<\/button>/);
  assert.match(component, /Ange mängd/);
  assert.match(component, /Referenstid per/);
  assert.match(component, /readOnly aria-readonly="true"/);
  assert.doesNotMatch(component, /updateLine\(line\.id, 'referenceRateOverride'/);
  assert.match(component, /Referenstiden hämtas från källunderlaget och kan inte ändras/);
  assert.match(component, /Egen uppskattad tid/);
  assert.match(component, /updateLine\(line\.id, 'ownTime'/);
});


test('search is submitted in place and the work rows and totals share one panel', () => {
  const component = readFileSync(new URL('./TimeEstimateCalculator.jsx', import.meta.url), 'utf8');
  assert.match(component, /setSearchedQuery\(itemSearch\.trim\(\)\)/);
  assert.match(component, /te-search-button/);
  assert.match(component, /te-work-list-title/);
  assert.doesNotMatch(component, /<h2>2\. Dina arbetsmoment<\/h2>/);
  assert.match(component, /<h2>2\. Spara tidsuppskattningen<\/h2>/);
  assert.match(component, /SaveDestinationPanel/);
  assert.match(component, /onSaveCalculation=\{\(\)=>save\('saved'\)\}/);
  assert.match(component, /onSaveToProject=\{\(\)=>save\('project'\)\}/);
});


test('searching for altan finds the source-referenced trall construction items', () => {
  const component = readFileSync(new URL('./TimeEstimateCalculator.jsx', import.meta.url), 'utf8');
  assert.match(component, /\['altan', 'terrass', 'trall', 'trädäck'\]\.some\(term => query\.includes\(term\)\)/);
  assert.match(component, /item\.workArt === 23 && \['401','402','403'\]\.includes\(item\.point\)/);
  const items = TIME_ESTIMATE_DATA.items.filter(item => item.workArt === 23 && ['401','402','403'].includes(item.point));
  assert.equal(items.length, 3);
  assert.deepEqual(items.map(item => item.unit), ['m','m','m']);
});


test('one search result list allows adding several matching work items without closing or clearing the search', () => {
  const component = readFileSync(new URL('./TimeEstimateCalculator.jsx', import.meta.url), 'utf8');
  assert.match(component, /Välj arbetsmoment – du kan lägga till flera/);
  assert.match(component, /visibleItems\.map/);
  assert.match(component, /addSelectedItem\(item\.id, true\)/);
  assert.match(component, /setSearchedQuery\(''\)/);
  assert.match(component, /alreadyAdded \? 'Tillagd'/);
  assert.doesNotMatch(component, /<select value="" onChange=\{event => addSelectedItem/);
});


test('search results can be hidden and reopened without clearing the search', () => {
  const component = readFileSync(new URL('./TimeEstimateCalculator.jsx', import.meta.url), 'utf8');
  assert.match(component, /showSearchResults, setShowSearchResults/);
  assert.match(component, /Dölj sökresultat/);
  assert.match(component, /Visa sökresultat för/);
  assert.match(component, /searchedQuery && showSearchResults/);
  assert.match(component, /searchedQuery && !showSearchResults/);
});


test('search presents all matching work items without a limiting material filter', () => {
  const component = readFileSync(new URL('./TimeEstimateCalculator.jsx', import.meta.url), 'utf8');
  assert.doesNotMatch(component, /MATERIAL_TERMS|materialsForItem|materialOptions|selectedMaterials|<summary>Material/);
  assert.match(component, /<summary>Arbetsmoment/);
  assert.match(component, /visibleItems\.map/);
  assert.doesNotMatch(component, /visibleItems\.slice\(0,100\)/);
  assert.match(component, /selectedWorkItemIds/);
  assert.match(component, /Lägg till valda/);
  assert.match(component, /Markera ett eller flera arbetsmoment i listan/);
  assert.match(component, /Återställ val/);
  assert.doesNotMatch(component, /selectedWorkArts|selectedChapters|Arbetstyp|Delområde/);
  const bjalklag = TIME_ESTIMATE_DATA.items.filter(item => [item.point, item.activity, item.chapterName, item.comment, item.workArtName].join(' ').toLocaleLowerCase('sv-SE').includes('bjälklag'));
  assert.equal(bjalklag.length, 60);
  assert.match(component, /Ange mängd/);
  assert.match(component, /item\.unit/);
  for (const term of ['takpapp', 'råspont', 'bärläkt', 'ströläkt', 'hängränna', 'stuprör']) assert.ok(component.includes(term));
  assert.equal(TIME_ESTIMATE_DATA.items.length, 979);
  assert.equal(TIME_ESTIMATE_DATA.items.find(item => item.workArt === 24 && item.point === '409').activity, 'Underlagspapp på yttertak');
  assert.equal(TIME_ESTIMATE_DATA.items.find(item => item.workArt === 24 && item.point === '403').activity, 'Spontade bräder på yttertak');
  assert.equal(TIME_ESTIMATE_DATA.items.find(item => item.workArt === 24 && item.point === '408').activity, 'Hängrännor eller stuprör av plast eller plåt');
});
