import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const migrationPath = new URL('../supabase/migrations/20261203070000_project_openings_update_permissions.sql', import.meta.url);

test('project opening UPDATE policy requires company membership and creator/admin authority in USING and WITH CHECK', async () => {
  const sql = await readFile(migrationPath, 'utf8');
  assert.match(sql, /drop policy if exists "Company members can update project openings"/i);
  assert.match(sql, /for update\s+to authenticated/i);
  assert.equal((sql.match(/private\.is_company_member\(project_openings\.company_id\)/g) || []).length, 2);
  assert.equal((sql.match(/private\.can_manage_company\(project_openings\.company_id\)/g) || []).length, 2);
  assert.equal((sql.match(/project_openings\.created_by = \(select auth\.uid\(\)\)/g) || []).length, 2);
  assert.equal((sql.match(/p\.created_by = \(select auth\.uid\(\)\)/g) || []).length, 2);
  assert.equal((sql.match(/with check\s*\(/gi) || []).length, 1);
});

test('project opening edits only change marker fields and never reassign project, photo, company or creator', async () => {
  const store = await readFile(new URL('./projectStore.js', import.meta.url), 'utf8');
  const saveOpening = store.match(/export async function saveOpening\([\s\S]*?\n}\n/)?.[0];
  assert.ok(saveOpening, 'saveOpening implementation should exist');
  assert.match(saveOpening, /\.from\('project_openings'\)\.update\(editableValues\)/);
  assert.match(saveOpening, /marker_number:\s*value\.number/);
  assert.match(saveOpening, /opening_type:\s*value\.type/);
  assert.match(saveOpening, /module_width_mm:\s*value\.widthMm/);
  assert.match(saveOpening, /module_height_mm:\s*value\.heightMm/);
  assert.match(saveOpening, /x_percent:\s*value\.x/);
  assert.match(saveOpening, /y_percent:\s*value\.y/);
  assert.doesNotMatch(saveOpening.match(/const editableValues = \{[\s\S]*?\n  \};/)?.[0] || '', /company_id|project_id|photo_id|created_by/);
});
