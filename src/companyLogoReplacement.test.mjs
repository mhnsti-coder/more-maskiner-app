import test from 'node:test';
import assert from 'node:assert/strict';
import { replaceCompanyLogo } from './companyLogoReplacement.js';

test('uploads and saves the new logo before deleting the previous logo', async () => {
  const events = [];
  const result = await replaceCompanyLogo({
    companyId: 'company-1',
    file: { name: 'new.png' },
    previousPath: 'company-1/logo-old.jpg',
    uploadLogo: async (id, file) => { events.push('upload'); return id + '/logo-new.png'; },
    updateCompany: async path => { events.push('update:' + path); return { success: true }; },
    removeLogo: async path => { events.push('remove:' + path); return { error: null }; },
  });
  assert.deepEqual(events, [
    'upload',
    'update:company-1/logo-new.png',
    'remove:company-1/logo-old.jpg',
  ]);
  assert.equal(result.cleanupError, null);
  assert.equal(result.updated.success, true);
});

test('keeps the previous logo when saving the company fails and cleans up the new upload', async () => {
  const removed = [];
  await assert.rejects(() => replaceCompanyLogo({
    companyId: 'company-1',
    file: { name: 'new.png' },
    previousPath: 'company-1/logo-old.jpg',
    uploadLogo: async id => id + '/logo-new.png',
    updateCompany: async () => { throw new Error('database update failed'); },
    removeLogo: async path => { removed.push(path); return { error: null }; },
  }), /database update failed/);
  assert.deepEqual(removed, ['company-1/logo-new.png']);
});

test('reports old-logo cleanup failure after the new logo is saved', async () => {
  const result = await replaceCompanyLogo({
    companyId: 'company-1',
    file: { name: 'new.png' },
    previousPath: 'company-1/logo-old.jpg',
    uploadLogo: async id => id + '/logo-new.png',
    updateCompany: async () => ({ success: true }),
    removeLogo: async () => ({ error: { message: 'delete denied' } }),
  });
  assert.equal(result.updated.success, true);
  assert.match(result.cleanupError.message, /delete denied/);
});

test('overwrites the same stable logo path without deleting the active logo', async () => {
  const events = [];
  const stablePath = 'company-1/logo';
  const result = await replaceCompanyLogo({
    companyId: 'company-1',
    file: { name: 'replacement.webp' },
    previousPath: stablePath,
    uploadLogo: async (id) => { events.push('upload'); return id + '/logo'; },
    updateCompany: async path => { events.push('update:' + path); return { success: true }; },
    removeLogo: async path => { events.push('remove:' + path); return { error: null }; },
  });
  assert.deepEqual(events, ['upload', 'update:company-1/logo']);
  assert.equal(result.nextPath, stablePath);
  assert.equal(result.cleanupError, null);
});
