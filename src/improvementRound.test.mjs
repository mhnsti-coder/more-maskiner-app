import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const projects = readFileSync(new URL('./ProjectsWorkspace.jsx', import.meta.url), 'utf8');
const interninfo = readFileSync(new URL('./Interninfo.jsx', import.meta.url), 'utf8');
const globalInterninfo = readFileSync(new URL('./GlobalInterninfo.jsx', import.meta.url), 'utf8');
const pdf = readFileSync(new URL('./pdfExport.js', import.meta.url), 'utf8');
const styles = readFileSync(new URL('./style.css', import.meta.url), 'utf8');

test('Project photos can be selected from a library and uploaded in batches', () => {
  assert.match(projects, /type="file"[^>]+multiple/);
  assert.doesNotMatch(projects, /capture="environment"/);
  assert.match(projects, /for\(let index=0;index<files\.length;index\+=1\)/);
  assert.match(projects, /saveFacade\(/);
});

test('Company and Global Interninfo provide a clear explicit mark-as-read control', () => {
  assert.match(interninfo, /className="interninfo-mark-read"/);
  assert.match(globalInterninfo, /className="interninfo-mark-read"/);
  assert.match(styles, /\.interninfo-mark-read/);
});

test('Purchase PDF separates material, amount and length/comment columns', () => {
  assert.match(pdf, /MATERIAL \/ ARTIKEL/);
  assert.match(pdf, /ANTAL/);
  assert.match(pdf, /LÄNGD \/ KOMMENTAR/);
  assert.match(pdf, /valueText\.indexOf\(' · '\)/);
});
