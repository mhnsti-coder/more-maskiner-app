import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('clicking an existing facade marker does not bubble into placement of a new marker', async () => {
  const source = await readFile(new URL('./ProjectsWorkspace.jsx', import.meta.url), 'utf8');
  assert.match(source, /className="opening-pin"[^>]*onClick=\{e=>e\.stopPropagation\(\)\}/);
});

test('project PDF uses the shared ByggKalk JPEG logo in the lower-right corner on every page', async () => {
  const source = await readFile(new URL('./ProjectsWorkspace.jsx', import.meta.url), 'utf8');
  assert.match(source, /import \{ BYGGKALK_LOGO_JPEG \} from '\.\/byggkalkLogo\.js';/);
  assert.match(source, /const pageCount=pdf\.getNumberOfPages\(\);[\s\S]*?for\(let page=1;page<=pageCount;page\+\+\)\{[\s\S]*?pdf\.setPage\(page\);[\s\S]*?pdf\.addImage\('data:image\/jpeg;base64,'\+BYGGKALK_LOGO_JPEG,'JPEG',180,279,14,14\);/);
});
