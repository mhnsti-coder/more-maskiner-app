import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('Interninfo authors retain access to their own recipient-restricted posts and files', async () => {
  const sql = await readFile(new URL('../supabase/migrations/20261204010000_interninfo_recipients.sql', import.meta.url), 'utf8');
  const postPolicy = sql.match(/create policy "Interninfo members can read addressed company posts"[\s\S]*?;/i)?.[0];
  const metadataPolicy = sql.match(/create policy "Interninfo recipients can read attachment metadata"[\s\S]*?;/i)?.[0];
  const storagePolicy = sql.match(/create policy "Interninfo recipients can read attachments"[\s\S]*?;/i)?.[0];
  assert.ok(postPolicy && metadataPolicy && storagePolicy);
  assert.match(postPolicy, /author_id = \(select auth\.uid\(\)\)/i);
  assert.match(metadataPolicy, /p\.author_id = \(select auth\.uid\(\)\)/i);
  assert.match(storagePolicy, /p\.author_id = \(select auth\.uid\(\)\)/i);
  for (const policy of [postPolicy, metadataPolicy, storagePolicy]) {
    assert.match(policy, /cardinality\([^)]*recipient_user_ids\) = 0/i);
    assert.match(policy, /any\([^)]*recipient_user_ids\)/i);
  }
});
