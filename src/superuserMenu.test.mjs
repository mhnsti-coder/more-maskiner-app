import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const main = readFileSync(new URL('./main.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('./style.css', import.meta.url), 'utf8');

test('global Superuser actions are grouped in a role-specific dropdown', () => {
  assert.match(main, /!memberPreview&&isSuperuser&&<div className="superuser-menu-wrap"/);
  assert.match(main, /aria-haspopup="menu"/);
  assert.match(main, /Superuserpanel/);
  assert.match(main, /Adminverktyg/);
  assert.match(main, /Testa medarbetarläge/);
  assert.match(main, /KeyRound size=\{15\}\/>Byt lösenord/);
  assert.match(main, /LogOut size=\{15\}\/>Logga ut/);
  assert.match(main, /\(!isSuperuser\|\|memberPreview\)&&<div className="superuser-account-actions"/, 'Superuser account actions are removed from the crowded top bar outside preview mode');
  assert.match(main, /!memberPreview&&!isSuperuser&&company\.role==='admin'/, 'ordinary company admins keep their standalone Admin button');
  assert.match(main, /company\.role==='admin'&&\(!isSuperuser\|\|memberPreview\)/, 'the preview user can return to the admin view');
  assert.match(css, /\.superuser-menu-wrap\{position:relative/);
  assert.match(css, /\.superuser-menu\{position:absolute/);
});
