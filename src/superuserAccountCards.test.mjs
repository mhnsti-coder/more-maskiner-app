import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('./SuperuserPanel.jsx', import.meta.url), 'utf8');
const styles = readFileSync(new URL('./style.css', import.meta.url), 'utf8');
const adminFunction = readFileSync(new URL('../supabase/functions/superuser-admin/index.ts', import.meta.url), 'utf8');

test('Superuser account directory is compact, searchable and paginated', () => {
  assert.match(panel, /superuser-user-compact-row/);
  assert.match(panel, /Sök namn, e-post eller företag/);
  assert.match(panel, /Visar .* av \{userTotal\} användare/);
  assert.match(panel, /Sida \{userPage\} av \{totalUserPages\}/);
  assert.match(panel, /loadUsers\(page,appliedQuery,userFilter\)/);
  assert.match(panel, /data\.total!==undefined\?Number\(data\.total\):\(Array\.isArray\(data\.users\)\?data\.users\.length:0\)/);
  assert.match(panel, /formatLastSignIn\(user\.last_sign_in_at\)/);
  assert.match(panel, /user\.memberships\.map/);
  assert.match(adminFunction, /admin\.auth\.admin\.listUsers\(\{ page: authPage, perPage: 1000 \}\)/);
  assert.match(adminFunction, /filteredUsers\.slice\(start, start \+ perPage\)/);
  assert.match(adminFunction, /membership\.company_name/);
  assert.match(adminFunction, /searchable\.includes\(query\)/);
  assert.match(styles, /\.superuser-user-compact-row/);
  assert.match(styles, /\.superuser-pagination/);
});

test('Last login is presented as last registered login, not online presence', () => {
  assert.match(panel, /Senast inloggad/);
  assert.match(panel, /Aldrig inloggad/);
  assert.match(panel, /const formatLastSignIn/);
});

test('Risky superuser actions remain inside the selected user detail view', () => {
  assert.match(panel, /expandedUserId===user\.id/);
  assert.match(panel, /\{banned\?'Aktivera':'Inaktivera'\} kontot för \{accountLabel\}/);
  assert.match(panel, /Radera kontot för \{accountLabel\} permanent\?/);
  assert.match(panel, /Koppla bort \{displayName\} från \{companyName\}/);
  assert.match(panel, /Flytta till annat företag/);
  assert.match(panel, /Detta ersätter användarens nuvarande företagskopplingar/);
});

test('Expanded account details have an explicit return-to-list control', () => {
  assert.match(panel, /Tillbaka till användarlistan/);
  assert.match(panel, /onClick=\{\(\)=>setExpandedUserId\(''\)\}/);
  assert.match(styles, /\.superuser-detail-close/);
});
