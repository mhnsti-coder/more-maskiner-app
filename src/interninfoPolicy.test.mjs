import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const migrationPath = new URL('../supabase/migrations/20261203050000_interninfo_company_isolation.sql', import.meta.url);

test('Interninfo post deletion policy checks manager rights against the post company', async () => {
  const sql = await readFile(migrationPath, 'utf8');
  const policy = sql.match(/create policy "Interninfo managers can delete posts"[\\s\\S]*?;/i)?.[0];
  assert.ok(policy, 'delete policy should exist');
  assert.match(policy, /for delete to authenticated using \\(private\\.can_manage_company\\(interninfo_posts\\.company_id\\)\\)/i);
  assert.doesNotMatch(policy, /interninfo_attachments\\.company_id/i);
});
