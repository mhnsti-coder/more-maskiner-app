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
