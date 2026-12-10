import test from 'node:test';
import assert from 'node:assert/strict';
import { getUserActivityStatus, formatActivityDate, USER_ACTIVITY_RECENT_WINDOW_MS } from './userActivity.js';

const now = Date.parse('2026-12-10T12:00:00Z');

test('an active session is shown as active even when the last write is older', () => {
  assert.equal(getUserActivityStatus({ last_activity_at: '2026-12-10T11:00:00Z' }, { isActive: true, now }), 'active');
});

test('activity within seven days is recent', () => {
  assert.equal(getUserActivityStatus({ last_activity_at: new Date(now - 1000).toISOString() }, { now }), 'recent');
});

test('activity older than seven days is inactive', () => {
  assert.equal(getUserActivityStatus({ last_activity_at: new Date(now - USER_ACTIVITY_RECENT_WINDOW_MS - 1).toISOString() }, { now }), 'inactive');
});

test('an account with no sign-in and no recorded activity is never logged in', () => {
  assert.equal(getUserActivityStatus({ last_sign_in_at: null, last_activity_at: null }, { now }), 'never');
});

test('an account with a sign-in but no recorded interaction is not labelled never logged in', () => {
  assert.equal(getUserActivityStatus({ last_sign_in_at: '2026-12-09T08:00:00Z', last_activity_at: null }, { now }), 'inactive');
});

test('activity date formatter handles missing values', () => {
  assert.equal(formatActivityDate(null, now), 'Ej registrerad');
});
