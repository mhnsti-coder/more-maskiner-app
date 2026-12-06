import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const migration = readFileSync(new URL('../supabase/migrations/20261203040000_company_members_minimum_privileges.sql', import.meta.url), 'utf8');

test('company membership updates are restricted to the role column', () => {
  assert.ok(migration.includes('revoke update on table public.company_members from authenticated;'));
  assert.ok(migration.includes('grant update (role) on table public.company_members to authenticated;'));
  assert.doesNotMatch(migration, /grant\s+(?:insert|update\s+on\s+table)\s+public\.company_members/i);
});

test('membership policy prevents ordinary role edits from changing owner membership', () => {
  assert.ok(migration.includes('drop policy if exists "Company admins can update memberships"'));
  assert.ok(migration.includes("company_members.role <> 'owner'"));
  assert.ok(migration.includes("company_members.role = 'member'"));
  assert.ok(migration.includes('private.is_company_owner(company_members.company_id)'));
});

test('Company admins may manage only member rows, never other admins or the owner', () => {
  const panel = readFileSync(new URL('./CompanyMembersPanel.jsx', import.meta.url), 'utf8');
  const policy = readFileSync(new URL('../supabase/migrations/20261207120000_company_admin_member_management.sql', import.meta.url), 'utf8');
  assert.match(panel, /company\.role === 'admin' && member\.role === 'member'/);
  assert.match(panel, /Ändra namn/);
  assert.match(policy, /company_members\.role = 'member'/);
  assert.match(policy, /private\.is_company_owner/);
  assert.match(policy, /grant update \(role, full_name\)/);
  assert.match(policy, /Company admins can remove memberships/);
});

test('Admin capabilities remain visible when the company has no employees to manage', () => {
  const panel = readFileSync(new URL('./CompanyMembersPanel.jsx', import.meta.url), 'utf8');
  assert.match(panel, /members\.length === 0/);
  assert.match(panel, /Inga medarbetare ännu/);
  assert.match(panel, /Ändra namn/);
  assert.match(panel, /Ändra behörighet/);
  assert.match(panel, /Återställ lösenord/);
  assert.match(panel, /Ta bort medarbetare/);
});
