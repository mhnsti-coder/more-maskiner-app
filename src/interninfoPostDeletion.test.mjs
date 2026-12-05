import test from 'node:test';
import assert from 'node:assert/strict';
import { deleteInterninfoPost } from './interninfoPostDeletion.js';

test('deletes storage objects, attachment metadata, then post', async () => {
  const calls = [];
  const result = await deleteInterninfoPost({
    removeObjects: async () => { calls.push('storage'); return { error: null }; },
    deleteAttachmentMetadata: async () => { calls.push('metadata'); return { error: null }; },
    deletePost: async () => { calls.push('post'); return { error: null }; },
  });
  assert.deepEqual(calls, ['storage', 'metadata', 'post']);
  assert.deepEqual(result, { phase: 'complete', error: null });
});

test('stops before deleting metadata when storage removal fails', async () => {
  const calls = [];
  const result = await deleteInterninfoPost({
    removeObjects: async () => { calls.push('storage'); return { error: { message: 'storage failed' } }; },
    deleteAttachmentMetadata: async () => { calls.push('metadata'); return { error: null }; },
    deletePost: async () => { calls.push('post'); return { error: null }; },
  });
  assert.equal(result.phase, 'storage');
  assert.deepEqual(calls, ['storage']);
});

test('keeps post when attachment metadata cleanup fails', async () => {
  const calls = [];
  const result = await deleteInterninfoPost({
    removeObjects: async () => { calls.push('storage'); return { error: null }; },
    deleteAttachmentMetadata: async () => { calls.push('metadata'); return { error: { message: 'metadata failed' } }; },
    deletePost: async () => { calls.push('post'); return { error: null }; },
  });
  assert.equal(result.phase, 'metadata');
  assert.deepEqual(calls, ['storage', 'metadata']);
});

test('keeps post when post deletion fails after attachment cleanup', async () => {
  const calls = [];
  const result = await deleteInterninfoPost({
    removeObjects: async () => { calls.push('storage'); return { error: null }; },
    deleteAttachmentMetadata: async () => { calls.push('metadata'); return { error: null }; },
    deletePost: async () => { calls.push('post'); return { error: { message: 'post failed' } }; },
  });
  assert.equal(result.phase, 'post');
  assert.deepEqual(calls, ['storage', 'metadata', 'post']);
});
