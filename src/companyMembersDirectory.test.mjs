import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('./CompanyMembersPanel.jsx', import.meta.url), 'utf8');
const listFunction = readFileSync(new URL('../supabase/functions/company-list-members/index.ts', import.meta.url), 'utf8');

test('Member list uses a protected server lookup for profile names and email fallback', () => {
  assert.match(panel, /functions\.invoke\('company-list-members'/);
  assert.match(panel, /row\.display_name\?\.trim\(\).*row\.full_name\?\.trim\(\).*row\.email\?\.trim\(\).*'Användare'/);
  assert.doesNotMatch(panel, /Medlem \$\{row\.user_id\.slice/);
  assert.match(listFunction, /auth\.getUser\(token\)/);
  assert.match(listFunction, /\["owner", "admin"\]\.includes\(callerMembership\.role\)/);
  assert.match(listFunction, /auth\.admin\.getUserById/);
  assert.match(listFunction, /metadata\.full_name/);
  assert.match(listFunction, /fullName \|\| metadataName/);
  assert.match(listFunction, /metadata\.first_name/);
  assert.match(listFunction, /metadata\.given_name/);
  assert.match(listFunction, /composedName \|\| firstName \|\| email \|\| "Användare"/);
  assert.match(listFunction, /first name is a valid display name on its own/);
});

test('Admin controls remain visible but disabled when only non-manageable accounts exist', () => {
  assert.match(panel, /!members\.some\(canManageTarget\)/);
  assert.match(panel, /Ditt eget administratörskonto kan inte ändras eller tas bort här/);
  assert.match(panel, /Ändra behörighet/);
  assert.match(panel, /Återställ lösenord/);
  assert.match(panel, /Ta bort medarbetare/);
  assert.match(panel, /Bjud in medarbetare/);
});
