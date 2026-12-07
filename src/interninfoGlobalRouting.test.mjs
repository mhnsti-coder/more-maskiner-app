import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = path => readFile(new URL(path, import.meta.url), 'utf8');

test('Global Interninfo grants Superuser only company-wide and explicitly addressed posts', async () => {
  const sql = await read('../supabase/migrations/20261207180000_global_interninfo_routing.sql');
  const selectPolicy = sql.match(/create policy "Interninfo global recipients can read posts"[\s\S]*?;/i)?.[0] || '';
  assert.match(selectPolicy, /recipient_scope = 'all'[\s\S]*public\.is_superuser\(\)/i);
  assert.match(selectPolicy, /recipient_scope = 'superuser'[\s\S]*public\.is_superuser\(\)/i);
  assert.match(selectPolicy, /recipient_scope = 'selected'[\s\S]*any\(recipient_user_ids\)/i);
  assert.match(selectPolicy, /author_id = \(select auth\.uid\(\)\)/i);
});

test('Company recipient payload fails closed if a client omits the scope', async () => {
  const sql = await read('../supabase/migrations/20261207180000_global_interninfo_routing.sql');
  assert.match(sql, /recipient_scope = 'selected' and cardinality\(recipient_user_ids\) > 0/);
  assert.match(sql, /recipient_scope in \('all','superuser'\) and cardinality\(recipient_user_ids\) = 0/);
});

test('Superuser UI lists global posts and sends to selected users or all active companies', async () => {
  const ui = await read('./GlobalInterninfo.jsx');
  const main = await read('./main.jsx');
  assert.match(ui, /from\('interninfo_posts'\)[\s\S]*order\('created_at'/);
  assert.match(ui, /action:'list_companies'/);
  assert.match(ui, /action:'list_users'/);
  assert.match(ui, /recipient_scope:target\.scope/);
  assert.match(ui, /recipientMode==='all'/);
  assert.match(ui, /selectedRecipients\.includes\(entry\.key\)/);
  assert.match(main, /active==='superuser-interninfo'\?<GlobalInterninfo/);
});

test('Company Interninfo includes the explicit Endast Superuser recipient choice', async () => {
  const ui = await read('./Interninfo.jsx');
  assert.match(ui, /<option value="superuser">Endast Superuser<\/option>/);
  assert.match(ui, /recipientMode==='superuser'\?'superuser'/);
});
