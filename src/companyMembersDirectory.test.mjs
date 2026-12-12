import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('./CompanyMembersPanel.jsx', import.meta.url), 'utf8');
const profile = readFileSync(new URL('./ProfilePanel.jsx', import.meta.url), 'utf8');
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

test('Company admins can add, view, call and update optional member phone numbers', () => {
  assert.match(panel, /Telefonnummer \(frivilligt\)/);
  assert.match(panel, /type="tel"/);
  assert.match(panel, /href=\{'tel:' \+ member\.phone\}/);
  assert.match(panel, /action: 'update_phone'/);
  assert.match(panel, /Ändra telefon/);
  assert.match(listFunction, /body\.action === "update_phone"/);
  assert.match(listFunction, /user_metadata: \{ \.+\(target\.user\.user_metadata/);
  assert.match(listFunction, /phone: typeof metadata\.phone/);
});

test('Company colleagues directory is available to company members and stays company-scoped', () => {
  const colleagues = readFileSync(new URL('./CompanyColleaguesPanel.jsx', import.meta.url), 'utf8');
  const main = readFileSync(new URL('./main.jsx', import.meta.url), 'utf8');
  assert.match(main, /<CompanyColleaguesPanel company=\{company\}/);
  assert.match(main, /Kollegor/);
  assert.match(colleagues, /functions\.invoke\('company-list-members'/);
  assert.match(colleagues, /body:\s*\{companyId:company\.id\}/);
  assert.match(colleagues, /href=\{'tel:'\+member\.phone\}/);
  assert.match(listFunction, /if \(!callerMembership\)/);
  assert.match(listFunction, /body\.action === "update_phone" && !\["owner", "admin"\]\.includes\(callerMembership\.role\)/);
});

test('Members can update only their own phone number from Min profil', () => {
  const main = readFileSync(new URL('./main.jsx', import.meta.url), 'utf8');
  assert.match(main, /<ProfilePanel company=\{company\}/);
  assert.match(main, /Min profil/);
  assert.match(profile, /action: 'update_my_phone'/);
  assert.match(profile, /Namn/);
  assert.match(profile, /E-postadress/);
  assert.match(profile, /Telefonnummer/);
  assert.match(listFunction, /body\.action === "update_my_phone"/);
  assert.match(listFunction, /updateUserById\(caller\.id/);
  assert.match(listFunction, /user_metadata: \{ \.+\(ownUser\.user\.user_metadata/);
  assert.doesNotMatch(listFunction.slice(listFunction.indexOf('if (body.action === "update_my_phone")'), listFunction.indexOf('if (body.action === "update_phone")')), /body\.userId/);
});
