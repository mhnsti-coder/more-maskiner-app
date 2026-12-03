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
