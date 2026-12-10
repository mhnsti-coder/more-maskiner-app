import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const migration = readFileSync(new URL('../supabase/migrations/20261204020000_superuser_presence.sql', import.meta.url), 'utf8');
const activityMigration = readFileSync(new URL('../supabase/migrations/20261210100000_create_user_last_activity.sql', import.meta.url), 'utf8');
const edge = readFileSync(new URL('../supabase/functions/user-presence/index.ts', import.meta.url), 'utf8');
const admin = readFileSync(new URL('../supabase/functions/superuser-admin/index.ts', import.meta.url), 'utf8');
const auth = readFileSync(new URL('./AuthGate.jsx', import.meta.url), 'utf8');
const panel = readFileSync(new URL('./SuperuserPanel.jsx', import.meta.url), 'utf8');

test('presence storage is inaccessible to browser roles and indexed by activity', () => {
  assert.match(migration, /enable row level security/i);
  assert.match(migration, /revoke all .* from anon, authenticated, public/i);
  assert.match(migration, /grant all .* to service_role/i);
  assert.match(migration, /last_activity_at desc/i);
});

test('presence endpoint authenticates users and restricts listing to global superusers', () => {
  assert.match(edge, /const token = authorization\.replace/);
  assert.match(edge, /auth\.getUser\(token\)/);
  assert.match(edge, /rpc\("is_superuser"\)/);
  assert.match(edge, /2 \* 60 \* 1000/, 'recent sessions remain visible for two minutes');
  assert.match(edge, /< 45_000 \? "active" : "recent"/, 'active status uses a 45-second heartbeat threshold');
  assert.match(edge, /last_activity_at\.gte\.\$\{cutoff\},signed_out_at\.gte\.\$\{cutoff\}/, 'recently signed-out sessions remain visible only inside the cutoff');
  assert.match(edge, /signed_out_at/);
  assert.match(edge, /sort\(\(a, b\) => new Date\(b\.last_seen_at\)/);
  assert.match(edge, /activityByUser\.get\(row\.user_id\)/, 'the display timestamp comes from stored user interaction history');
  assert.match(edge, /last_activity_at.*signed_out_at/);
  assert.match(edge, /return reply\(\{ users: \[\.\.\.deduped\] \}/, 'presence users must serialize as a JSON array');
  assert.match(edge, /heartbeat/);
});

test('client reports activity and explicit sign-out to the presence endpoint', () => {
  assert.match(auth, /user-presence/);
  assert.match(auth, /pointerdown/);
  assert.match(auth, /companyId: company\?\.id \|\| null/);
  assert.match(auth, /action: 'signout'/);
  assert.match(auth, /sendPresence\('activity'\)/, 'real interactions are persisted separately');
  assert.match(auth, /setInterval\(refreshHeartbeat, 30000\)/);
  assert.match(auth, /now - lastInteractionAt >= 120000/, 'an idle open tab stops sending active heartbeats');
  assert.match(auth, /clearInterval\(heartbeatInterval\)/);
  assert.match(auth, /Närvaron kunde inte uppdateras/ , 'heartbeat failures are reported without breaking the app');
});

test('Superuser panel distinguishes active and recently active users', () => {
  assert.match(panel, /Inloggade användare/);
  assert.match(panel, /Nyligen aktiv/);
  assert.match(panel, /Array\.isArray\(data\.users\)\?data\.users:\[\]/, 'panel must guard unexpected presence payloads');
  assert.match(panel, /setInterval\(loadPresence,15000\)/);
  assert.match(panel, /presenceRequestInFlight\.current/ , 'polling does not start overlapping list requests');
  assert.match(panel, /finally\{presenceRequestInFlight\.current=false;setPresenceLoading\(false\);\}/);
  assert.match(panel, /Nyligen utloggade kan visas/ , 'the UI explains the recent sign-out window');
});

test('presence company names come from the already fetched company lookup, not an array relation', () => {
  assert.match(edge, /company\?\.name \|\| "Inget företag"/);
  assert.doesNotMatch(edge, /member\?\.companies\?\.name/);
});


test('Superuser account list displays the latest successful sign-in or never-logged-in state', () => {
  assert.ok(admin.includes('last_sign_in_at: user.last_sign_in_at'), 'the Superuser endpoint supplies Supabase Auth last sign-in data');
  assert.match(panel, /Senast inloggad:/, 'the account list labels the sign-in timestamp');
  assert.ok(panel.includes('user.last_sign_in_at'), 'the account list reads the supplied timestamp');
  assert.match(panel, /Aldrig inloggad/, 'accounts without a successful sign-in are identified');
});


test('persistent activity history is inaccessible to browser roles', () => {
  assert.match(activityMigration, /create table public\.user_last_activity/i);
  assert.match(activityMigration, /enable row level security/i);
  assert.match(activityMigration, /revoke all .* from public, anon, authenticated/i);
  assert.match(activityMigration, /grant all .* to service_role/i);
});
