import test from 'node:test';
import assert from 'node:assert/strict';
import { createLegacySurveyBackup, serializeLegacySurveyBackup, LEGACY_SURVEY_BACKUP_FORMAT } from './legacySurveyBackup.js';

test('legacy survey backup preserves all facade photos and opening measurements', () => {
  const surveys = [{ id: 's1', name: 'Villa', facades: [{ id: 'front', photo: 'data:image/jpeg;base64,abc', objects: [{ id: 'o1', kind: 'window', width: '12', height: '14', x: 25, y: 40 }] }] }];
  const backup = createLegacySurveyBackup(surveys);
  assert.equal(backup.format, LEGACY_SURVEY_BACKUP_FORMAT);
  assert.equal(backup.version, 1);
  assert.equal(backup.surveyCount, 1);
  assert.equal(backup.surveys[0].facades[0].photo, surveys[0].facades[0].photo);
  assert.deepEqual(backup.surveys[0].facades[0].objects[0], surveys[0].facades[0].objects[0]);
});

test('legacy survey backup serialization is valid JSON and does not mutate source records', () => {
  const surveys = [{ id: 's1', facades: [{ id: 'front', objects: [{ id: 'o1' }] }] }];
  const original = JSON.stringify(surveys);
  const parsed = JSON.parse(serializeLegacySurveyBackup(surveys));
  assert.equal(parsed.format, LEGACY_SURVEY_BACKUP_FORMAT);
  assert.equal(JSON.stringify(surveys), original);
});

test('legacy survey backup rejects invalid archive input', () => {
  assert.throws(() => createLegacySurveyBackup(null), /ogiltigt format/);
});
