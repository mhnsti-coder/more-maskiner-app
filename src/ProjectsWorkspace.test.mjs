import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('clicking an existing facade marker does not bubble into placement of a new marker', async () => {
  const source = await readFile(new URL('./ProjectsWorkspace.jsx', import.meta.url), 'utf8');
  assert.match(source, /className="opening-pin"[^>]*onClick=\{e=>e\.stopPropagation\(\)\}/);
});
