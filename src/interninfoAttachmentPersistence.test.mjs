import test from 'node:test';
import assert from 'node:assert/strict';
import { persistInterninfoAttachment } from './interninfoAttachmentPersistence.js';

test('creates attachment metadata before uploading and returns its id', async () => {
  const calls = [];
  const id = await persistInterninfoAttachment({
    createMetadata: async () => { calls.push('metadata'); return { data: { id: 'a1' }, error: null }; },
    uploadObject: async () => { calls.push('upload'); return { error: null }; },
    removeObject: async () => { calls.push('remove'); return { error: null }; },
    deleteMetadata: async () => { calls.push('rollback'); return { error: null }; },
  });
  assert.equal(id, 'a1');
  assert.deepEqual(calls, ['metadata', 'upload']);
});

test('removes partial object before rolling back metadata after upload failure', async () => {
  const calls = [];
  await assert.rejects(() => persistInterninfoAttachment({
    createMetadata: async () => ({ data: { id: 'a1' }, error: null }),
    uploadObject: async () => { calls.push('upload'); return { error: { message: 'upload failed' } }; },
    removeObject: async () => { calls.push('remove'); return { error: null }; },
    deleteMetadata: async id => { calls.push('delete:' + id); return { error: null }; },
  }), /upload failed/);
  assert.deepEqual(calls, ['upload', 'remove', 'delete:a1']);
});

test('retains metadata if object cleanup fails', async () => {
  const calls = [];
  await assert.rejects(() => persistInterninfoAttachment({
    createMetadata: async () => ({ data: { id: 'a1' }, error: null }),
    uploadObject: async () => ({ error: { message: 'upload failed' } }),
    removeObject: async () => ({ error: { message: 'cleanup failed' } }),
    deleteMetadata: async () => { calls.push('rollback'); return { error: null }; },
  }), /metadata har sparats/i);
  assert.deepEqual(calls, []);
});

test('reports metadata rollback failure after successful object cleanup', async () => {
  await assert.rejects(() => persistInterninfoAttachment({
    createMetadata: async () => ({ data: { id: 'a1' }, error: null }),
    uploadObject: async () => ({ error: { message: 'upload failed' } }),
    removeObject: async () => ({ error: null }),
    deleteMetadata: async () => ({ error: { message: 'database unavailable' } }),
  }), /metadata kunde inte återställas/);
});

test('does not upload when metadata creation fails', async () => {
  let uploaded = false;
  await assert.rejects(() => persistInterninfoAttachment({
    createMetadata: async () => ({ data: null, error: { message: 'metadata failed' } }),
    uploadObject: async () => { uploaded = true; return { error: null }; },
    removeObject: async () => ({ error: null }),
    deleteMetadata: async () => ({ error: null }),
  }), /metadata failed/);
  assert.equal(uploaded, false);
});
