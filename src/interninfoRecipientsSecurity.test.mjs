import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const migration = readFileSync(new URL('../supabase/migrations/20261204010000_interninfo_recipients.sql', import.meta.url), 'utf8');
const push = readFileSync(new URL('../supabase/functions/interninfo-push/index.ts', import.meta.url), 'utf8');
const ui = readFileSync(new URL('./Interninfo.jsx', import.meta.url), 'utf8');

test('Recipient selection is persisted and limited to members of the same company', () => {
  assert.match(migration, /recipient_user_ids uuid\[\] not null default '\{\}'::uuid\[\]/);
  assert.match(migration, /private\.can_manage_company\(company_id\)/);
  assert.match(migration, /cm\.company_id = interninfo_posts\.company_id/);
  assert.match(migration, /cm\.user_id = recipient\.user_id/);
  assert.match(ui, /recipient_user_ids:recipientMode==='selected'\?selectedRecipients:\[\]/);
  assert.match(ui, /selectedRecipients\.length===0/);
});

test('Post reads are restricted to addressed company members and the author', () => {
  assert.match(migration, /private\.is_company_member\(company_id\)/);
  assert.match(migration, /author_id = \(select auth\.uid\(\)\)/);
  assert.match(migration, /\(select auth\.uid\(\)\) = any\(recipient_user_ids\)/);
});

test('Attachment metadata and private Storage reads inherit the parent post recipient rules', () => {
  assert.match(migration, /from public\\.interninfo_posts p/);
  assert.match(migration, /p\.company_id = interninfo_attachments\.company_id/);
  assert.match(migration, /p\.recipient_user_ids/);
  assert.match(migration, /drop policy if exists "Staff can view Interninfo attachment files" on storage\\.objects/i);
  assert.match(migration, /bucket_id = 'interninfo-attachments'/);
  assert.match(migration, /split_part\(name,'\/',2\)::uuid/);
});

test('Push requires a company manager, the post author, and only eligible recipients', () => {
  assert.match(push, /\["owner", "admin"\]\.includes\(membership\.role\)/);
  assert.match(push, /post\.author_id !== authData\.user\.id/);
  assert.match(push, /post\.recipient_user_ids/);
  assert.match(push, /addressedIds\.includes\(userId\)/);
  assert.match(push, /\.in\("user_id", recipientIds\)/);
});
