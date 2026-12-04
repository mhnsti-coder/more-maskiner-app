import test from 'node:test';
import assert from 'node:assert/strict';
import { legacyDimensionDmToMm, legacyOpeningToProjectOpening, legacySurveyImportPlan, legacyFacadeTag, legacyPhotoDataUrlInfo, LEGACY_PHOTO_MAX_BYTES } from './legacySurveyImport.js';

test('legacy decimeter dimensions convert exactly to whole millimeters', () => {
  assert.equal(legacyDimensionDmToMm('12'), 1200);
  assert.equal(legacyDimensionDmToMm('10,5'), 1050);
  assert.equal(legacyDimensionDmToMm('0'), null);
  assert.equal(legacyDimensionDmToMm(''), null);
  assert.equal(legacyDimensionDmToMm('10.005'), null);
});

test('legacy opening mapping retains type, position and notes and rejects unknown types', () => {
  assert.deepEqual(legacyOpeningToProjectOpening({ kind: 'door', width: '9', height: '21', x: 25.5, y: 80, notes: ' Entré ' }, 3), {
    number: 3, type: 'door', widthMm: 900, heightMm: 2100, x: 25.5, y: 80, notes: 'Entré',
  });
  assert.equal(legacyOpeningToProjectOpening({ width: '', height: '12', x: 10, y: 20, kind: 'window' }, 1), null);
  assert.equal(legacyOpeningToProjectOpening({ width: '10', height: '12', x: 10, y: 20, kind: 'unknown' }, 1), null);
});

test('legacy photo validation allows supported image types and rejects invalid or oversized data URLs', () => {
  assert.deepEqual(legacyPhotoDataUrlInfo('data:image/jpeg;base64,YWJj'), { mimeType: 'image/jpeg', estimatedBytes: 3 });
  assert.equal(legacyPhotoDataUrlInfo('data:image/svg+xml;base64,YWJj'), null);
  assert.equal(legacyPhotoDataUrlInfo('not-a-data-url'), null);
  const oversized = 'data:image/jpeg;base64,' + 'A'.repeat(Math.ceil((LEGACY_PHOTO_MAX_BYTES + 1) * 4 / 3));
  assert.equal(legacyPhotoDataUrlInfo(oversized), null);
});

test('legacy import plan creates stable per-facade identity and retains unmeasured markers for review', () => {
  const plan = legacySurveyImportPlan({ id: 'survey 1', facades: [{ id: 'front', label: 'Framsida', photo: 'data:image/jpeg;base64,abc', objects: [{ id: 'a', kind: 'window', width: '12', height: '14', x: 10, y: 20 }, { id: 'b', width: '', height: '', x: 30, y: 40 }] }] });
  assert.equal(plan[0].tag, legacyFacadeTag('survey 1', 'front'));
  assert.equal(plan[0].photo, 'data:image/jpeg;base64,abc');
  assert.equal(plan[0].openings[0].value.widthMm, 1200);
  assert.equal(plan[0].openings[1].value, null);
});

test('legacy photo identity index is unique per project and company for imported facade tags only', async () => {
  const { readFile } = await import('node:fs/promises');
  const sql = await readFile(new URL('../supabase/migrations/20261203060000_legacy_project_photo_identity.sql', import.meta.url), 'utf8');
  assert.match(sql, /create unique index if not exists project_photos_legacy_import_identity_unique/i);
  assert.match(sql, /on public\.project_photos\s*\(project_id, company_id, name\)/i);
  assert.match(sql, /where name like '\[BK-LEGACY:%'/i);
});
