import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const main = readFileSync(new URL('./main.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('./style.css', import.meta.url), 'utf8');

test('global Superuser actions are grouped in a role-specific dropdown', () => {
  assert.match(main, /isSuperuser&&!memberPreview \? <div className="superuser-menu-wrap"/);
  assert.match(main, /aria-haspopup="menu"/);
  assert.match(main, /Superuserpanel/);
  assert.match(main, /Adminverktyg/);
  assert.match(main, /Testa medarbetarläge/);
  assert.match(main, /KeyRound size=\{15\}\/>Byt lösenord/);
  assert.match(main, /LogOut size=\{15\}\/>Logga ut/);
  assert.match(main, /: <div className="superuser-account-actions">/, 'account buttons are grouped in the alternate toolbar state');
  assert.match(main, /isSuperuser&&!memberPreview \\? <div className=/, 'global Superuser gets a dedicated compact menu');
  assert.match(main, /company\.role==='admin'&&memberPreview&&<button/, 'the preview user can return to the admin view');
  assert.match(css, /\.superuser-menu-wrap\{position:relative/);
  assert.match(css, /\.superuser-menu\{position:absolute/);
});
