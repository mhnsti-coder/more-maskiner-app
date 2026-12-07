import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const migration = read('../supabase/migrations/20261207100000_company_access_suspension.sql');
const authGate = read('./AuthGate.jsx');
const superuser = read('./SuperuserPanel.jsx');
const adminFunction = read('../supabase/functions/superuser-admin/index.ts');

test('Company suspension migration is repeatable and defaults existing companies to active', () => {
  assert.match(migration, /add column if not exists is_blocked boolean not null default false/);
  assert.match(migration, /if not exists \([\s\S]*companies_blocked_reason_length/);
  assert.match(migration, /c\.is_blocked = false/);
  assert.match(migration, /private\.is_company_member/);
  assert.match(migration, /private\.can_manage_company/);
  assert.match(migration, /Company members can view their companies/);
});

test('AuthGate shows suspension notice without exposing company data and tolerates an unapplied migration', () => {
  assert.match(authGate, /is_blocked, blocked_at, blocked_reason/);
  assert.match(authGate, /Keep the existing app usable before the separately approved schema migration/);
  assert.match(authGate, /blockedCompany && !isSuperuser/);
  assert.match(authGate, /Företaget är tillfälligt spärrat/);
  assert.match(authGate, /setBlockedCompany/);
});

test('Global Superuser can suspend and restore a company with an audit reason', () => {
  assert.match(superuser, /set_company_block/);
  assert.match(superuser, /window\.prompt/);
  assert.match(superuser, /window\.confirm/);
  assert.match(superuser, /Spärra företag/);
  assert.match(superuser, /Häv spärr/);
  assert.match(adminFunction, /body\.action === "set_company_block"/);
  assert.match(adminFunction, /block_company_requested/);
  assert.match(adminFunction, /unblock_company_requested/);
  assert.match(adminFunction, /blocked_by: caller\.id/);
  assert.match(adminFunction, /blocked_reason: null/);
});

test('Company suspension is checked in service-role server functions', () => {
  for (const path of [
    '../supabase/functions/company-invite-member/index.ts',
    '../supabase/functions/company-list-members/index.ts',
    '../supabase/functions/company-member-password-reset/index.ts',
    '../supabase/functions/interninfo-push/index.ts',
    '../supabase/functions/user-presence/index.ts',
  ]) {
    const source = read(path);
    assert.match(source, /is_blocked/);
    assert.match(source, /Företaget är tillfälligt spärrat/);
  }
});
