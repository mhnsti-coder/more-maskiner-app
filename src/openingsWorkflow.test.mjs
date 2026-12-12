import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const component = readFileSync(new URL('./OpeningsSurvey.jsx', import.meta.url), 'utf8');
const store = readFileSync(new URL('./projectStore.js', import.meta.url), 'utf8');

test('new documentation opens directly and offers the common save destinations', () => {
  assert.match(component, /initialProjectId\?null:blank\(\)/);
  assert.doesNotMatch(component, /<h2>Välj projekt<\/h2>/);
  assert.match(component, /SaveDestinationPanel/);
  assert.match(component, /onSaveCalculation=\{saveStandalone\}/);
  assert.match(component, /onSaveToProject=\{\(\)=>saveToProject\(\)\}/);
});

test('documentation automatically syncs to its selected project and keeps a local recovery copy', () => {
  assert.match(component, /setTimeout\(\(\)=>\{queueSync\(snapshot\)/);
  assert.match(component, /importLegacySurveyToProject\(\{survey:item,projectId:item\.projectId/);
  assert.match(component, /cloudSynced:true/);
  assert.match(component, /Synkningen misslyckades/);
  assert.doesNotMatch(component, /onClick=\{save\}/);
});

test('legacy local drafts remain accessible from the documentation workspace', () => {
  assert.match(component, /<details className="opening-archive no-print">/);
  assert.match(component, /surveys\.filter\(item=>!item\.cloudSynced\)/);
  assert.match(component, /Äldre dokumentation på den här enheten/);
});

test('autosave does not re-upload an unchanged existing facade photo on every measurement edit', () => {
  assert.match(store, /replaceExistingPhotos = true/);
  assert.match(store, /if \(replaceExistingPhotos\)/);
  assert.match(component, /replaceExistingPhotos:replacePhotos/);
});

test('project editing loads saved facade markers and persists edits directly to the project', () => {
  assert.match(component, /getProjectBundle\(initialProjectId,company\.id\)/);
  assert.match(component, /saveProjectSurvey/);
  assert.match(component, /if\(!object\.width\|\|!object\.height\)continue/);
  assert.match(component, /saveOpening\(/);
  assert.match(component, /deleteOpening\(/);
  assert.match(component, /replaceFacadeImage\(/);
  assert.match(component, /Ändringar sparas automatiskt i projektet/);
});


test('legacy facade storage tags are removed from visible facade headings', () => {
  assert.match(component, /cleanFacadeLabel/);
  assert.ok(component.includes(String.raw`replace(/^\[BK-LEGACY`));
  assert.match(component, /label:cleanFacadeLabel\(f\.name\)/);
});

test('editing a project always shows all four house sides and saves newly added facade photos to that project', () => {
  assert.match(component, /facades:\[\.\.\.SIDES\.map/);
  assert.match(component, /id:'new-'\+sideId/);
  assert.match(component, /saveFacade\(\{projectId:snapshot\.projectId/);
  assert.match(component, /name:facade\.label/);
  assert.match(component, /replaceFacadeImage\(/);
});
