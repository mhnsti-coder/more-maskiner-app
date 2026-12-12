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

test('Admin menu uses dark readable form fields and a bounded mobile scroll container', () => {
  assert.match(css, /\.admin-modal \.company-profile-field input[\s\S]*?background:#111213/);
  assert.match(css, /\.modal-backdrop:has\(\.admin-modal\)/);
  assert.match(css, /max-height:calc\(100dvh/);
});

test('Superuser can add, view and edit optional user phone numbers', () => {
  assert.match(panel, /Telefonnummer \(frivilligt\)/);
  assert.match(panel, /type="tel"/);
  assert.match(panel, /user\.phone/);
  assert.match(panel, /href=\{"tel:"\+user\.phone\}/);
  assert.match(panel, /update_user/);
  assert.match(edge, /phone: typeof user\.user_metadata\?\.phone/);
  assert.match(edge, /phone_changed: phone !== undefined/);
  assert.match(edge, /user_metadata: \{/);
});

const insight = readFileSync(new URL('./CompanyInsightWorkspace.jsx', import.meta.url), 'utf8');
const insightEdge = readFileSync(new URL('../supabase/functions/superuser-company-insight/index.ts', import.meta.url), 'utf8');
test('Company insight exposes time estimates and diary as read-only sections', () => {
  assert.match(insight, /nav\('time-estimates'\)/);
  assert.match(insight, /nav\('diary'\)/);
  assert.match(insight, /Tidsuppskattningar/);
  assert.match(insight, /Alla företagets tidsregistreringar/);
  assert.match(insightEdge, /list_time_estimates/);
  assert.match(insightEdge, /list_diary_entries/);
  assert.match(insightEdge, /view_company_time_estimates/);
  assert.match(insightEdge, /view_company_diary/);
  assert.match(insightEdge, /eq\("company_id",body\.companyId\)/);
});
