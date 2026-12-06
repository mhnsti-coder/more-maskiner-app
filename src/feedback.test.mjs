import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');

test('feedback is available to signed-in users and records company/user context',()=>{
 const main=read('./main.jsx');
 const panel=read('./FeedbackPanel.jsx');
 assert.match(main,/FeedbackPanel company=\{company\} session=\{session\}/);
 assert.match(main,/setShowFeedback\(true\)/);
 assert.match(panel,/company_id:company\.id,user_id:session\.user\.id,message:clean/);
 assert.match(panel,/app_feedback/);
});

test('feedback database policy allows company members to submit but only superusers to read',()=>{
 const migration=read('../supabase/migrations/20261206100000_create_app_feedback.sql');
 assert.match(migration,/private\.is_company_member\(company_id\)/);
 assert.match(migration,/user_id = \(select auth\.uid\(\)\)/);
 assert.match(migration,/using \(\(select public\.is_superuser\(\)\)\)/i);
 assert.match(migration,/char_length\(btrim\(message\)\) between 1 and 4000/i);
});
