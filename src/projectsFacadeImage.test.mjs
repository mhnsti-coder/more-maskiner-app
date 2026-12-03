import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('facade images keep their natural aspect ratio so marker coordinates stay aligned', async () => {
  const css = await readFile(new URL('./projects.css', import.meta.url), 'utf8');
  assert.match(css, /\.facade-photo-wrap img\{display:block;width:100%;height:auto\}/);
  assert.doesNotMatch(css, /\.facade-photo-wrap img\{[^}]*max-height/);
  assert.doesNotMatch(css, /@media print\{[^}]*facade-photo-wrap img\{[^}]*max-height/s);
});
