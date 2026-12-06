import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const invite = readFileSync(new URL('../supabase/functions/company-invite-member/index.ts', import.meta.url), 'utf8');
const panel = readFileSync(new URL('./CompanyMembersPanel.jsx', import.meta.url), 'utf8');

test('Company invitations require an authenticated caller and verified company role', () => {
  assert.match(invite, /const token = authorization\.replace/);
  assert.match(invite, /auth\.getUser\(token\)/);
  assert.match(invite, /\["owner", "admin"\]\.includes\(membership\.role\)/);
  assert.match(invite, /Endast företagsägaren kan bjuda in administratörer/);
  assert.match(invite, /company_members/);
  assert.match(invite, /invited_by: caller\.id/);
});

test('New invitees receive a Supabase email invitation with a controlled HTTPS redirect', () => {
  assert.match(invite, /inviteUserByEmail/);
  assert.match(invite, /redirectTo/);
  assert.ok(invite.includes('https://'));
  assert.match(invite, /allowedOrigins\.has\(origin\)/);
});

test('Invitation input is normalized and bounded before account lookup', () => {
  assert.match(invite, /toLowerCase\(\)/);
  assert.match(invite, /email\.length > 254/);
  assert.match(invite, /fullName\.length > 120/);
  assert.match(invite, /validUuid\(companyId\)/);
});

test('The company members interface sends invitation details to the protected function', () => {
  assert.match(panel, /functions\.invoke\('company-invite-member'/);
  assert.match(panel, /companyId: company\.id/);
  assert.match(panel, /email: email\.trim\(\)/);
  assert.match(panel, /fullName: fullName\.trim\(\)/);
});


test('The interface clearly distinguishes emailed invitations from existing accounts added directly', () => {
  assert.match(panel, /har redan ett ByggKalk-konto och har lagts till direkt i företaget/);
  assert.match(panel, /Inget inbjudningsmejl behövdes/);
  assert.match(panel, /Nya användare får en inbjudan via e-post/);
});


test('An existing company member gets a successful idempotent response instead of a misleading error', () => {
  assert.match(invite, /alreadyMember: true/);
  assert.match(panel, /data\.alreadyMember/);
  assert.match(panel, /finns redan med i företaget/);
});

test('Password reset by company admins is limited to member accounts', () => {
  const reset = readFileSync(new URL('../supabase/functions/company-member-password-reset/index.ts', import.meta.url), 'utf8');
  assert.match(reset, /membership\.role === "admin" && targetMembership\.role !== "member"/);
  assert.match(reset, /targetMembership\.role === "owner"/);
});
