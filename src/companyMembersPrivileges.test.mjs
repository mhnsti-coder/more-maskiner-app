import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const migration = readFileSync(new URL('../supabase/migrations/20261203040000_company_members_minimum_privileges.sql', import.meta.url), 'utf8');

test('company membership updates are restricted to the role column', () => {
  assert.match(migration, /revoke update on table public\.company_members from authenticated/i);
  assert.match(migration, /grant update \(role\) on public\.company_members to authenticated/i);
  assert.doesNotMatch(migration, /grant\s+(?:insert|update\s+on\s+table)\s+public\.company_members/i);
});

test('membership policy prevents ordinary role edits from changing owner membership', () => {
  assert.match(migration, /drop policy if exists "Company admins can update memberships"/i);
  assert.match(migration, /company_members\.role <> 'owner'/i);
  assert.match(migration, /company_members\.role = 'member'/i);
  assert.match(migration, /private\.is_company_owner\(company_members\.company_id\)/i);
  assert.match(migration, /invited_by|company-invite-member/i);
});
