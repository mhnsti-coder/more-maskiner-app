import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('clicking an existing facade marker does not bubble into placement of a new marker', async () => {
  const source = await readFile(new URL('./ProjectsWorkspace.jsx', import.meta.url), 'utf8');
  assert.match(source, /className="opening-pin"[^>]*onClick=\{e=>e\.stopPropagation\(\)\}/);
});

test('project PDF uses the shared ByggKalk footer while retaining the company logo in its header', async () => {
  const source = await readFile(new URL('./ProjectsWorkspace.jsx', import.meta.url), 'utf8');
  assert.ok(source.includes("import {jsPDF, addByggKalkPdfFooter, getCompanyLogoDataUrl, downloadReportPdf} from './pdfExport.js'"));
  assert.ok(source.includes('addByggKalkPdfFooter(pdf)'));
  assert.match(source, /companyLogoDataUrl/);
});

test('project archive opens the existing window and door documentation in edit mode', async () => {
  const source = await readFile(new URL('./ProjectsWorkspace.jsx', import.meta.url), 'utf8');
  assert.match(source, /Lägg till eller redigera fasadbilder/);
  assert.match(source, /onEditOpenings\?\.\(bundle\.project\.id\)/);
  assert.doesNotMatch(source, /initialProjectId=\{bundle\.project\.id\}/);
  assert.doesNotMatch(source, /<OpeningsSurvey/);
  assert.doesNotMatch(source, /placeholder="Namn på fasaden"/);
});


test('window and door section appears with project content before calculations and documents, with edit action after facade photos', async () => {
  const source = await readFile(new URL('./ProjectsWorkspace.jsx', import.meta.url), 'utf8');
  const facade = source.indexOf('<section className="project-facades">');
  const calculations = source.indexOf('<section className="project-calculations">');
  const documents = source.indexOf('<section className="project-documents">');
  const photoGrid = source.indexOf('<div className="facade-grid">', facade);
  const edit = source.indexOf('project-edit-openings', facade);
  assert.ok(facade >= 0 && calculations > facade && documents > calculations, 'facades should be grouped near the top of project content');
  assert.ok(edit > photoGrid && photoGrid > facade, 'edit action should follow the facade photo grid');
});


test('window and door details use a compact result row with thumbnail and Visa resultat', async () => {
  const source = await readFile(new URL('./ProjectsWorkspace.jsx', import.meta.url), 'utf8');
  assert.match(source, /<details className="project-calculation-item project-facade-item">/);
  assert.match(source, /project-facade-preview/);
  assert.match(source, /<span>Visa resultat/);
  assert.match(source, /project-facade-content/);
});

test('window and door section uses the same outer card styling as project calculations', async () => {
  const styles = await readFile(new URL('./projects.css', import.meta.url), 'utf8');
  assert.match(styles, /\.project-facades\{margin:18px 0;padding:15px;background:#1b1c1e;border:1px solid #383a3d;border-radius:11px;color:#eee\}/);
});


test('project purchase list excludes time estimates and leaves missing dimensions for supplier completion', async () => {
  const source = await readFile(new URL('./ProjectsWorkspace.jsx', import.meta.url), 'utf8');
  assert.ok(source.includes("calculations.filter(item=>item.calculation_type!=='time_estimate')"));
  assert.ok(source.includes("title:''"));
  assert.ok(source.includes("marking:project.project_number||''"));
  assert.ok(source.includes("projectName:project.name||''"));
  assert.ok(source.includes("Dimension: kompletteras hos bygghandeln"));
  assert.ok(source.includes("Inköpslista PDF"));
});


test('existing projects allow managers to add, change, or clear planned end date', async () => {
 const source = await readFile(new URL('./ProjectsWorkspace.jsx', import.meta.url), 'utf8');
 const store = await readFile(new URL('./projectStore.js', import.meta.url), 'utf8');
 assert.match(source, /updatePlannedProjectEndDate/);
 assert.match(source, /Planerat slutdatum/);
 assert.match(source, /savePlannedEndDate/);
 assert.match(store, /export async function updatePlannedProjectEndDate/);
 assert.match(store, /planned_end_date: value/);
 assert.match(store, /Planerat slutdatum kan inte vara före startdatum/);
});


test('project-wide window and door labels are consistent on photos, rows, editor and PDF', async () => {
  const source = await readFile(new URL('./ProjectsWorkspace.jsx', import.meta.url), 'utf8');
  assert.match(source, /const buildOpeningLabels=\(facades,openings\)/);
  assert.match(source, /type==='door'\?'D':'F'/);
  assert.match(source, /openingLabels\[o\.id\]/);
  assert.match(source, /nextOpeningLabel\(opening\.type\)/);
  assert.match(source, /openingLabels\[editingOpeningId\]/);
  assert.match(source, /pdf\.text\(String\(openingLabels\[o\.id\]\|\|o\.number\)/);
});
