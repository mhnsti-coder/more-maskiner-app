import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('project creation uses a dedicated form and persists every explicitly selected member', async () => {
  const source = await readFile(new URL('./CreateProjectWorkspace.jsx', import.meta.url), 'utf8');
  assert.match(source, /import \{saveProject,addProjectMember\} from '\.\/projectStore\.js'/);
  assert.match(source, /ProjectCreationFields value=\{draft\}/);
  assert.match(source, /selectedMembers\.includes\(member\.user_id\)/);
  assert.match(source, /for\(const userId of selectedMembers\)/);
  assert.match(source, /await addProjectMember\(\{projectId,companyId:company\.id,userId,addedBy:session\.user\.id\}\)/);
  assert.match(source, /await onCreated\?\.\(projectId\)/);
});

test('project creation route renders the dedicated create form rather than the project archive', async () => {
  const source = await readFile(new URL('./main.jsx', import.meta.url), 'utf8');
  assert.match(source, /active==='create-project'\?<CreateProjectWorkspace/);
  assert.match(source, /onCreateProject=\{\(\)=>\{setProjectView\(false\);setActive\('create-project'\);\}\}/);
});
