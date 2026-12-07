import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const migration = readFileSync(new URL('../supabase/migrations/20261204010000_interninfo_recipients.sql', import.meta.url), 'utf8');
const push = readFileSync(new URL('../supabase/functions/interninfo-push/index.ts', import.meta.url), 'utf8');
const ui = readFileSync(new URL('./Interninfo.jsx', import.meta.url), 'utf8');

test('Recipient selection is persisted and limited to members of the same company', () => {
  assert.ok(migration.includes("recipient_user_ids uuid[] not null default '{}'::uuid[]"));
  assert.ok(migration.includes('private.can_manage_company(company_id)'));
  assert.ok(migration.includes('cm.company_id = interninfo_posts.company_id'));
  assert.ok(migration.includes('cm.user_id = recipient.user_id'));
  assert.ok(ui.includes("recipient_user_ids:recipientMode==='selected'?selectedRecipients:[]"));
  assert.ok(ui.includes('selectedRecipients.length===0'));
});

test('Post reads are restricted to addressed company members and the author', () => {
  assert.ok(migration.includes('private.is_company_member(company_id)'));
  assert.ok(migration.includes('author_id = (select auth.uid())'));
  assert.ok(migration.includes('(select auth.uid()) = any(recipient_user_ids)'));
});

test('Read receipts require the caller to be an addressed recipient for insert, update and delete', () => {
  assert.ok(migration.includes('create policy "Users can mark own addressed Interninfo reads"'));
  assert.ok(migration.includes('create policy "Users can update own addressed Interninfo receipts"'));
  assert.ok(migration.includes('create policy "Users can remove own addressed Interninfo receipts"'));
  assert.ok(migration.includes('drop policy if exists "Users can mark own Interninfo reads"'));
  assert.ok(migration.includes('drop policy if exists "Users can update own Interninfo receipts"'));
  assert.ok(migration.includes('drop policy if exists "Users can remove own Interninfo receipts"'));
  assert.ok(migration.includes('private.is_company_member(p.company_id)'));
  assert.ok(migration.includes('cardinality(p.recipient_user_ids) = 0'));
  assert.ok(migration.includes('(select auth.uid()) = any(p.recipient_user_ids)'));
});

test('Attachment metadata and private Storage reads inherit the parent post recipient rules', () => {
  assert.ok(migration.includes('from public.interninfo_posts p'));
  assert.ok(migration.includes('p.company_id = interninfo_attachments.company_id'));
  assert.ok(migration.includes('p.recipient_user_ids'));
  assert.ok(migration.includes('drop policy if exists "Staff can view Interninfo attachment files" on storage.objects'));
  assert.ok(migration.includes("bucket_id = 'interninfo-attachments'"));
  assert.ok(migration.includes("split_part(name,'/',2)::uuid"));
});

test('Push permits any company member as author and only notifies eligible recipients', () => {
  assert.ok(push.includes("const isCompanyMember = !membershipError && Boolean(membership)"));
  assert.ok(push.includes("post.author_id !== authData.user.id && !isGlobalSuperuser") || push.includes("post.author_id !== authData.user.id"));
  assert.ok(push.includes('post.recipient_user_ids'));
  assert.ok(push.includes('scope === "superuser"'));
  assert.ok(push.includes('scope === "selected"'));
  assert.ok(push.includes('addressedIds'));
  assert.ok(push.includes('.in("user_id", recipientIds)'));
});

test('Read receipt SELECT is explicitly restricted to own receipts for addressed posts', () => {
  const selectMigration = readFileSync(new URL('../supabase/migrations/20261204110000_interninfo_read_receipts_recipient_select.sql', import.meta.url), 'utf8');
  assert.ok(selectMigration.includes('drop policy if exists "Users can read own Interninfo receipts"'));
  assert.ok(selectMigration.includes('create policy "Users can read own addressed Interninfo receipts"'));
  assert.ok(selectMigration.includes('for select'));
  assert.ok(selectMigration.includes('user_id = (select auth.uid())'));
  assert.ok(selectMigration.includes('private.is_company_member(p.company_id)'));
  assert.ok(selectMigration.includes('p.author_id = (select auth.uid())'));
  assert.ok(selectMigration.includes('cardinality(p.recipient_user_ids) = 0'));
  assert.ok(selectMigration.includes('(select auth.uid()) = any(p.recipient_user_ids)'));
});

test('Forward migration repairs all four live read-receipt operations', () => {
  const forward = readFileSync(new URL('../supabase/migrations/20261204110000_interninfo_read_receipts_recipient_select.sql', import.meta.url), 'utf8');
  for (const operation of ['select', 'insert', 'update', 'delete']) {
    assert.match(forward, new RegExp('for ' + operation));
  }
  for (const policy of [
    'Users can read own addressed Interninfo receipts',
    'Users can mark own addressed Interninfo reads',
    'Users can update own addressed Interninfo receipts',
    'Users can remove own addressed Interninfo receipts',
  ]) assert.ok(forward.includes('create policy "' + policy + '"'));
  assert.ok(forward.includes('drop policy if exists "Users can mark own Interninfo reads"'));
  assert.ok(forward.includes('drop policy if exists "Users can update own Interninfo receipts"'));
  assert.ok(forward.includes('drop policy if exists "Users can remove own Interninfo receipts"'));
});


test('All company members can compose Interninfo and select recipients', () => {
  const forward = readFileSync(new URL('../supabase/migrations/20261207190000_interninfo_member_sending.sql', import.meta.url), 'utf8');
  assert.ok(forward.includes('private.is_company_member(company_id)'));
  assert.ok(forward.includes('create policy "Company members can publish addressed Interninfo"'));
  assert.ok(ui.includes('const canPublish=true'));
  assert.ok(ui.includes('{showCompose&&<form className="interninfo-compose"'));
  assert.ok(ui.includes('recipientMode'));
});
