import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const migration = readFileSync(new URL('../supabase/migrations/20261204020000_superuser_presence.sql', import.meta.url), 'utf8');
const edge = readFileSync(new URL('../supabase/functions/user-presence/index.ts', import.meta.url), 'utf8');
const auth = readFileSync(new URL('./AuthGate.jsx', import.meta.url), 'utf8');
const panel = readFileSync(new URL('./SuperuserPanel.jsx', import.meta.url), 'utf8');

test('presence storage is inaccessible to browser roles and indexed by activity', () => {
  assert.match(migration, /enable row level security/i);
  assert.match(migration, /revoke all .* from anon, authenticated, public/i);
  assert.match(migration, /grant all .* to service_role/i);
  assert.match(migration, /last_activity_at desc/i);
});

test('presence endpoint authenticates users and restricts listing to global superusers', () => {
  assert.match(edge, /auth\.getUser\(\)/);
  assert.match(edge, /rpc\("is_superuser"\)/);
  assert.match(edge, /2 \* 60 \* 1000/);
  assert.match(edge, /signed_out_at/);
  assert.match(edge, /sort\(\(a, b\) => new Date\(b\.last_activity_at\)/);
  assert.match(edge, /last_activity_at.*signed_out_at/);
  assert.match(edge, /return reply\(\{ users: \[\.\.\.deduped\] \}/, 'presence users must serialize as a JSON array');
  assert.match(edge, /heartbeat/);
});

test('client reports activity and explicit sign-out to the presence endpoint', () => {
  assert.match(auth, /user-presence/);
  assert.match(auth, /pointerdown/);
  assert.match(auth, /companyId: company\?\.id \|\| null/);
  assert.match(auth, /action: 'signout'/);
  assert.match(auth, /setInterval\(ping, 30000\)/);
  assert.match(auth, /clearInterval\(heartbeatInterval\)/);
});

test('Superuser panel distinguishes active and recently active users', () => {
  assert.match(panel, /Inloggade användare/);
  assert.match(panel, /Nyligen aktiv/);
  assert.match(panel, /Array\.isArray\(data\.users\)\?data\.users:\[\]/, 'panel must guard unexpected presence payloads');
  assert.match(panel, /setInterval\(loadPresence,15000\)/);
});
