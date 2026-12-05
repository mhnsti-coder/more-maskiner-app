import test from 'node:test';
import assert from 'node:assert/strict';
import { persistFacadeObject } from './facadePersistence.js';

test('facade metadata is created before upload so failed upload can be cleaned under row-based Storage policy', async () => {
  const calls = [];
  const id = await persistFacadeObject({
    createMetadata: async () => { calls.push('metadata'); return { data: { id: 'photo-1' }, error: null }; },
    uploadObject: async () => { calls.push('upload'); return { error: null }; },
    removeObject: async () => { calls.push('remove'); return { error: null }; },
    deleteMetadata: async () => { calls.push('delete-metadata'); return { error: null }; },
  });
  assert.equal(id, 'photo-1');
  assert.deepEqual(calls, ['metadata', 'upload']);
});

test('failed facade upload removes the object before rolling back metadata', async () => {
  const calls = [];
  await assert.rejects(() => persistFacadeObject({
    createMetadata: async () => { calls.push('metadata'); return { data: { id: 'photo-1' }, error: null }; },
    uploadObject: async () => { calls.push('upload'); return { error: new Error('upload failed') }; },
    removeObject: async () => { calls.push('remove'); return { error: null }; },
    deleteMetadata: async id => { calls.push('delete-metadata:' + id); return { error: null }; },
  }), /upload failed/);
  assert.deepEqual(calls, ['metadata', 'upload', 'remove', 'delete-metadata:photo-1']);
});

test('failed Storage cleanup retains metadata for a safe retry', async () => {
  const calls = [];
  await assert.rejects(() => persistFacadeObject({
    createMetadata: async () => ({ data: { id: 'photo-1' }, error: null }),
    uploadObject: async () => ({ error: new Error('upload failed') }),
    removeObject: async () => { calls.push('remove'); return { error: new Error('cleanup failed') }; },
    deleteMetadata: async () => { calls.push('delete-metadata'); return { error: null }; },
  }), /städning kunde inte bekräftas/);
  assert.deepEqual(calls, ['remove']);
});

test('metadata creation failure never starts an upload', async () => {
  const calls = [];
  await assert.rejects(() => persistFacadeObject({
    createMetadata: async () => ({ data: null, error: new Error('metadata failed') }),
    uploadObject: async () => { calls.push('upload'); return { error: null }; },
    removeObject: async () => ({ error: null }),
    deleteMetadata: async () => ({ error: null }),
  }), /metadata failed/);
  assert.deepEqual(calls, []);
});
