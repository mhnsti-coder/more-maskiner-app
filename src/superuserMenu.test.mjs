import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const main = readFileSync(new URL('./main.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('./style.css', import.meta.url), 'utf8');

test('global Superuser and company accounts use role-specific dropdown menus', () => {
  assert.match(main, /isSuperuser&&!memberPreview \? <div className="superuser-menu-wrap"/);
  assert.match(main, /aria-haspopup="menu"/);
  assert.match(main, /Superuserpanel/);
  assert.match(main, /Adminverktyg/);
  assert.match(main, /Testa medarbetarläge/);
  assert.match(main, /setActive\('interninfo'\).*Interninfo/, 'global Superuser can open Interninfo from the Superuser menu');
  assert.match(main, /SYSTEMADMINISTRATION/);
  assert.match(main, /MITT KONTO/);
  assert.match(main, /KeyRound size=\{15\}\/>Byt lösenord/);
  assert.match(main, /LogOut size=\{15\}\/>Logga ut/);
  assert.match(main, /showAccountMenu&&<div className="superuser-menu account-menu"/, 'members and admins get the shared account dropdown');
  assert.match(main, /addEventListener\('click',closeMenusOnOutsideClick\)/, 'clicking outside closes an open account menu');
  assert.match(main, /removeEventListener\('click',closeMenusOnOutsideClick\)/, 'outside-click listener is cleaned up');
  assert.match(main, /Administrera företaget/);
  assert.match(main, /showColleagues&&<CompanyColleaguesPanel/, 'colleagues panel is available in member preview mode');
  assert.match(main, /<BookOpen size=\{15\}\/>Manual/, 'manual is available from the account and Superuser menus');
  assert.doesNotMatch(main, /CircleHelp|title="Hjälp"|aria-label="Öppna hjälp"/, 'the separate question-mark help button is removed');
  assert.match(main, /setActive\('interninfo'\)/, 'Interninfo opens from the dropdown');
  assert.match(main, /account-menu-count/, 'unread Interninfo count is displayed');
  assert.match(main, /!memberPreview&&company\.role==='admin'/, 'company administration is only shown to admins');
  assert.match(main, /onChangePassword\(\)/, 'password change remains available from the menu');
  assert.match(main, /onSignOut\(\)/, 'sign-out remains available from the menu');
  assert.match(css, /\.superuser-menu-wrap\{position:relative/);
  assert.match(css, /\.superuser-menu\{position:absolute/);
  assert.match(css, /\.account-menu-count/);
});
