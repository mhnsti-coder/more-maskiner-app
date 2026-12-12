import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createProjectDraft, validateOpening } from './projectValidation.js';

test('project draft trims text before cloud save', () => {
  const project = createProjectDraft({ name: '  Villa Andersson  ', customer: ' Kund ', notes: ' Anteckning ' });
  assert.equal(project.name, 'Villa Andersson');
  assert.equal(project.customer, 'Kund');
  assert.equal(project.notes, 'Anteckning');
  assert.equal('id' in project, false);
});

test('opening validation accepts manually entered module dimensions and image position', () => {
  const result = validateOpening({ type: 'window', number: 2, widthMm: '1180', heightMm: '1480', x: '35.5', y: '62', notes: 'Sovrum' });
  assert.equal(result.valid, true);
  assert.equal(result.value.widthMm, 1180);
  assert.equal(result.value.heightMm, 1480);
  assert.equal(result.value.number, 2);
  assert.equal(result.value.x, 35.5);
});

test('opening validation rejects missing dimensions, invalid number and out-of-image marker', () => {
  const result = validateOpening({ type: 'door', number: 0, widthMm: '', heightMm: -10, x: 120, y: -2 });
  assert.equal(result.valid, false);
  assert.equal(result.errors.length, 5);
});

test('saveFacade returns the ID produced by the persistence workflow', async () => {
  const source = await readFile(new URL('./projectStore.js', import.meta.url), 'utf8');
  const saveFacadeSource = source.split('export async function saveFacade')[1]?.split('const DOCUMENT_BUCKET')[0] || '';
  assert.match(saveFacadeSource, /const photoId = await persistFacadeObject\(/);
  assert.match(saveFacadeSource, /return photoId;/);
  assert.doesNotMatch(saveFacadeSource, /return data\.id;/);
});


test('legacy project photo imports replace the existing facade image in place', async () => {
  const source = await readFile(new URL('./projectStore.js', import.meta.url), 'utf8');
  const replaceSource = source.split('export async function replaceFacadeImage')[1]?.split('export async function saveFacade')[0] || '';
  assert.match(replaceSource, /upload\(photo\.storage_path[\s\S]*upsert:\s*true/);
  assert.match(replaceSource, /from\('project_photos'\)\.update/);
  assert.match(source, /await replaceFacadeImage\(\{ facadeId, companyId, userId, imageBlob, mimeType: imageBlob\.type \}\)/);
});

test('photo replacement policies restrict updates to active project-authorized members', async () => {
  const sql = await readFile(new URL('../supabase/migrations/20261204210000_authorize_project_photo_replacements.sql', import.meta.url), 'utf8');
  assert.match(sql, /private\.is_company_member\(company_id\)/);
  assert.match(sql, /private\.can_manage_company\(company_id\)/);
  assert.match(sql, /for update[\s\S]*with check/i);
  assert.match(sql, /storage\.objects[\s\S]*for update/i);
});


test('missing facade storage objects do not block opening a project', async () => {
  const source = await readFile(new URL('./projectStore.js', import.meta.url), 'utf8');
  const bundleSource = source.split('export async function getProjectBundle')[1]?.split('export async function replaceFacadeImage')[0] || '';
  assert.match(bundleSource, /imageUrl:\s*error\s*\?\s*null\s*:/);
  assert.match(bundleSource, /imageError:\s*error\?\.message/);
  assert.doesNotMatch(bundleSource, /fail\(error, 'Kunde inte öppna fasadbilden'\)/);
});

test('project workspace displays missing facade placeholders and preserves PDF output', async () => {
  const source = await readFile(new URL('./ProjectsWorkspace.jsx', import.meta.url), 'utf8');
  assert.match(source, /Fasadbilden saknas/);
  assert.match(source, /Projektet och sparade mått är kvar/);
  assert.match(source, /Fasadbild saknas – markeringar och mått visas i sammanställningen/);
});


test('deleting a project preserves its diary entries as historical records', async () => {
  const migration = await readFile(new URL('../supabase/migrations/20261212160000_preserve_project_diary_after_project_deletion.sql', import.meta.url), 'utf8');
  const diarySchema = await readFile(new URL('../supabase/migrations/202612110001_project_diary.sql', import.meta.url), 'utf8');
  assert.match(migration, /drop constraint if exists project_diary_project_company_fk/i);
  assert.doesNotMatch(migration, /delete\s+from\s+public\.project_diary_entries/i);
  assert.match(migration, /project_id remains as a historical identifier/i);
  assert.match(diarySchema, /project_name text not null/);
  assert.match(diarySchema, /with check[\s\S]*exists \(select 1 from public\.projects p where p\.id = project_diary_entries\.project_id/i);
});
