import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const adminMenu = readFileSync(new URL('./AdminMenu.jsx', import.meta.url), 'utf8');

test('company admin menu only manages members and displays release history', () => {
  assert.match(adminMenu, /Användaradministration/);
  assert.match(adminMenu, /Hantera medlemmar/);
  assert.match(adminMenu, /Versionshistorik/);
  assert.doesNotMatch(adminMenu, /Företagsuppgifter|Spara företagsuppgifter|organization_number|street_address/);
  assert.doesNotMatch(adminMenu, /from\('companies'\)/);
});
