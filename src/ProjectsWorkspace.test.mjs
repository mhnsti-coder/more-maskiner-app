import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('clicking an existing facade marker does not bubble into placement of a new marker', async () => {
  const source = await readFile(new URL('./ProjectsWorkspace.jsx', import.meta.url), 'utf8');
  assert.match(source, /className="opening-pin"[^>]*onClick=\{e=>e\.stopPropagation\(\)\}/);
});

test('project PDF uses the shared ByggKalk footer while retaining the company logo in its header', async () => {
  const source = await readFile(new URL('./ProjectsWorkspace.jsx', import.meta.url), 'utf8');
  assert.match(source, /import \{jsPDF, addByggKalkPdfFooter, getCompanyLogoDataUrl\} from '\.\/pdfExport\.js'/);
  assert.match(source, /addByggKalkPdfFooter\(pdf\)/);
  assert.match(source, /companyLogoDataUrl/);
});

test('project archive opens the existing window and door documentation in edit mode', async () => {
  const source = await readFile(new URL('./ProjectsWorkspace.jsx', import.meta.url), 'utf8');
  assert.match(source, /Redigera Fönster & dörrar/);
  assert.match(source, /initialProjectId=\{bundle\.project\.id\}/);
  assert.doesNotMatch(source, /placeholder="Namn på fasaden"/);
});


test('window and door section is grouped before project documents and edit button follows facade images', async () => {
  const source = await readFile(new URL('./ProjectsWorkspace.jsx', import.meta.url), 'utf8');
  const facade = source.indexOf('<section className="project-facades">');
  const documents = source.indexOf('<section className="project-documents">');
  const edit = source.indexOf('project-edit-openings');
  const gridEnd = source.indexOf('</div>\\n <button type="button" className="secondary-btn project-edit-openings"', facade);
  assert.ok(facade >= 0 && documents > facade, 'facade section should appear before documents');
  assert.ok(edit > gridEnd && gridEnd > facade, 'edit button should follow the facade image grid');
  assert.doesNotMatch(source.slice(facade, documents), /Redigera Fönster & dörrar/);
});
