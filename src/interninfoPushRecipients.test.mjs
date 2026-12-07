import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('Interninfo push respects company, selected-recipient and global Superuser scopes', async () => {
  const source = await readFile(new URL('../supabase/functions/interninfo-push/index.ts', import.meta.url), 'utf8');
  assert.match(source, /select\("id,company_id,title,author_id,recipient_user_ids,recipient_scope"\)/);
  assert.match(source, /post\.author_id !== authData\.user\.id && !isGlobalSuperuser/);
  assert.match(source, /scope === "superuser"/);
  assert.match(source, /scope === "selected"/);
  assert.match(source, /\[\.\.\.new Set\(\[\.\.\.companyIds, \.\.\.superuserIds\]\)\]/);
  assert.match(source, /\.in\("user_id", recipientIds\)/);
  assert.match(source, /callerClient\.rpc\("is_superuser"\)/);
});
