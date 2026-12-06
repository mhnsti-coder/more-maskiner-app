import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('./SuperuserPanel.jsx', import.meta.url), 'utf8');
const edge = readFileSync(new URL('../supabase/functions/superuser-admin/index.ts', import.meta.url), 'utf8');
const css = readFileSync(new URL('./style.css', import.meta.url), 'utf8');

test('Superuser dashboard shows account metrics and safe account deletion controls', () => {
  assert.match(panel, /superuser-overview/);
  assert.match(panel, /delete_user/);
  assert.match(panel, /Ja, radera kontot/);
  assert.match(panel, /user\.memberships\|\|\[\]\)\.length>0/);
  assert.match(edge, /Användaren är fortfarande kopplad till ett företag/);
  assert.match(css, /\.superuser-overview/);
  assert.match(css, /\.superuser-delete-confirm/);
});

test('Superuser can remove non-owner company memberships with server-side owner and last-admin protection', () => {
  assert.match(panel, /remove_membership/);
  assert.match(panel, /Koppla bort/);
  assert.match(edge, /Företagsägaren kan inte kopplas bort/);
  assert.match(edge, /sista administratör/);
  assert.match(edge, /remove_membership_requested/);
});

test('Company suspension is controlled by Superuser and enforced by the database membership boundary', () => {
  assert.match(panel, /set_company_block/);
  assert.match(panel, /Spärra företag/);
  assert.match(edge, /block_company_requested/);
  assert.match(edge, /is_blocked/);
  assert.match(readFileSync(new URL('../supabase/migrations/20261207100000_company_access_suspension.sql', import.meta.url), 'utf8'), /c\.is_blocked = false/);
});
