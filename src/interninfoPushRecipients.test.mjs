import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('Interninfo push respects the post recipient list', async () => {
  const source = await readFile(new URL('../supabase/functions/interninfo-push/index.ts', import.meta.url), 'utf8');
  assert.match(source, /select\("id,company_id,title,author_id,recipient_user_ids"\)/);
  assert.match(source, /post\.author_id !== authData\.user\.id/);
  assert.match(source, /const addressedIds = Array\.isArray\(post\.recipient_user_ids\) \? post\.recipient_user_ids : \[\]/);
  assert.match(source, /addressedIds\.length === 0 \|\| addressedIds\.includes\(userId\)/);
  assert.match(source, /\.in\("user_id", recipientIds\)/);
});
