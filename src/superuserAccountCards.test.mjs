import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('./SuperuserPanel.jsx', import.meta.url), 'utf8');
const styles = readFileSync(new URL('./style.css', import.meta.url), 'utf8');

test('Superuser accounts are separated into clearly labelled account cards', () => {
  assert.match(panel, /className="superuser-account-card"/);
  assert.match(panel, /Kontoåtgärder/);
  assert.match(panel, /Företagskopplingar/);
  assert.match(panel, /Aktivt konto/);
  assert.match(panel, /Inaktiverat konto/);
  assert.match(styles, /\.superuser-account-card/);
  assert.match(styles, /@media\(max-width:600px\)[\s\S]*\.superuser-account-actions/);
});

test('Risky superuser actions require confirmation and identify the target', () => {
  assert.match(panel, /Inaktivera kontot för \{accountLabel\}/);
  assert.match(panel, /Radera kontot för \{accountLabel\} permanent/);
  assert.match(panel, /Koppla bort \{displayName\} från \{companyName\}/);
  assert.doesNotMatch(panel, /window\.confirm\('Koppla bort/);
  assert.match(panel, /Flytta till annat företag/);
  assert.match(panel, /Detta ersätter användarens nuvarande företagskopplingar/);
});
