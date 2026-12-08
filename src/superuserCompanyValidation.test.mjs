import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../supabase/functions/superuser-admin/index.ts', import.meta.url), 'utf8');
const updateBlock = source.split('if (body.action === "update_company")')[1]?.split('if (body.action === "set_company_block")')[0] || '';
const emailRegexSource = updateBlock.match(/!\/(\^\[\^.*?\$)\/.test\(details\.email\)/)?.[1];

test('Company update email validation uses whitespace and dot escapes correctly', () => {
  assert.ok(emailRegexSource, 'update_company must validate a non-empty email using a regex literal');
  const emailPattern = new RegExp(emailRegexSource);
  assert.equal(emailPattern.test('info@byggkalk.se'), true);
  assert.equal(emailPattern.test('namn.efternamn@foretag.se'), true);
  assert.equal(emailPattern.test('fel adress@foretag.se'), false);
  assert.equal(emailPattern.test('fel@adress'), false);
  assert.equal(emailPattern.test('fel\\s@foretag.se'), false);
});

test('Company update retains field length and required-name validation', () => {
  assert.match(updateBlock, /!details\.name/);
  assert.match(updateBlock, /details\.email\.length > 254/);
  assert.match(updateBlock, /details\.street_address\.length > 200/);
  assert.match(updateBlock, /details\.postal_code\.length > 20/);
});
