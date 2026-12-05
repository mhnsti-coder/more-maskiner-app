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
