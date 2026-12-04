import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const edgePaths = [
  '../supabase/functions/company-invite-member/index.ts',
  '../supabase/functions/superuser-admin/index.ts',
  '../supabase/functions/user-presence/index.ts',
  '../supabase/functions/interninfo-push/index.ts',
];

test('all browser-facing Edge Functions allow this Vercel project Preview URLs without opening CORS to other projects', async () => {
  for (const path of edgePaths) {
    const source = await readFile(new URL(path, import.meta.url), 'utf8');
    assert.ok(source.includes('const isAllowedOrigin = (origin: string | null)'));
    assert.ok(source.includes('parsed.protocol === "https:"'));
    assert.ok(source.includes('more-maskiner-app-(?:git-)?[a-z0-9-]+-mhnsti-coder\\.vercel\\.app'));
    assert.ok(source.includes('origin && !isAllowedOrigin(origin)'));
    assert.ok(source.includes('isAllowedOrigin(origin) ? origin!'));
  }
});
