import test from 'node:test';
import assert from 'node:assert/strict';
import { removeStorageObjectsSafely } from './storageObjectCleanup.js';

test('returns immediately when Storage removes all paths', async () => {
  let checked = false;
  const result = await removeStorageObjectsSafely({
    paths: ['company/project/a.jpg'],
    removeObjects: async paths => ({ error: null, data: paths }),
    objectExists: async () => { checked = true; return { exists: true }; },
  });
  assert.equal(result.error, null);
  assert.equal(checked, false);
});

test('treats a failed remove as complete only when every path is confirmed absent', async () => {
  const result = await removeStorageObjectsSafely({
    paths: ['company/project/a.jpg', 'company/project/b.jpg', 'company/project/a.jpg'],
    removeObjects: async () => ({ error: { message: 'not found' } }),
    objectExists: async () => ({ exists: false }),
  });
  assert.equal(result.error, null);
  assert.deepEqual(result.alreadyMissing, ['company/project/a.jpg', 'company/project/b.jpg']);
});

test('does not continue when any file is still present after a failed remove', async () => {
  const result = await removeStorageObjectsSafely({
    paths: ['company/project/a.jpg', 'company/project/b.jpg'],
    removeObjects: async () => ({ error: { message: 'partial failure' } }),
    objectExists: async path => ({ exists: path.endsWith('b.jpg') }),
  });
  assert.match(result.error.message, /b\.jpg/);
});

test('does not hide errors from the existence check', async () => {
  const result = await removeStorageObjectsSafely({
    paths: ['company/project/a.jpg'],
    removeObjects: async () => ({ error: { message: 'delete failed' } }),
    objectExists: async () => ({ error: { message: 'list forbidden' } }),
  });
  assert.match(result.error.message, /status kunde inte kontrolleras/);
});
