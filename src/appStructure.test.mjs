import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const home = readFileSync(new URL('./HomeScreen.jsx', import.meta.url), 'utf8');
const fenceCalculator = readFileSync(new URL('./FenceCladdingCalculator.jsx', import.meta.url), 'utf8');
const homeStyles = readFileSync(new URL('./legacy.css', import.meta.url), 'utf8');
const admin = readFileSync(new URL('./AdminMenu.jsx', import.meta.url), 'utf8');
const members = readFileSync(new URL('./CompanyMembersPanel.jsx', import.meta.url), 'utf8');
const main = readFileSync(new URL('./main.jsx', import.meta.url), 'utf8');
const styles = readFileSync(new URL('./style.css', import.meta.url), 'utf8');
const projectWorkspace = readFileSync(new URL('./ProjectsWorkspace.jsx', import.meta.url), 'utf8');
const calculationResultCards = readFileSync(new URL('./CalculationResultCards.jsx', import.meta.url), 'utf8');
const pdfExport = readFileSync(new URL('./pdfExport.js', import.meta.url), 'utf8');
const savePanel = readFileSync(new URL('./SaveDestinationPanel.jsx', import.meta.url), 'utf8');
const openingsSurvey = readFileSync(new URL('./OpeningsSurvey.jsx', import.meta.url), 'utf8');
const superuserPanel = readFileSync(new URL('./SuperuserPanel.jsx', import.meta.url), 'utf8');
const projectStore = readFileSync(new URL('./projectStore.js', import.meta.url), 'utf8');
const projectStyles = readFileSync(new URL('./projects.css', import.meta.url), 'utf8');
const auth = readFileSync(new URL('./AuthGate.jsx', import.meta.url), 'utf8');
const diagnostics = readFileSync(new URL('./ViewportDiagnostics.jsx', import.meta.url), 'utf8');
const manifest = JSON.parse(readFileSync(new URL('../manifest.webmanifest', import.meta.url), 'utf8'));
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const icon = readFileSync(new URL('../icon.svg', import.meta.url), 'utf8');
const publicIcon = readFileSync(new URL('../public/icon.svg', import.meta.url), 'utf8');
const publicManifest = JSON.parse(readFileSync(new URL('../public/manifest.webmanifest', import.meta.url), 'utf8'));
const touchIcon = readFileSync(new URL('../public/apple-touch-icon.png', import.meta.url));

test('project archive opens window and door documentation for the selected project', () => {
  assert.match(main, /const \[openingProjectId,setOpeningProjectId\]=useState\(''\)/);
  assert.match(main, /onEditOpenings=\{projectId=>\{setReturnToProjectAfterEdit\(true\);setProjectOverviewSelectedId\(projectId\);setOpeningProjectId\(projectId\);setOpeningDraft\(null\);setOpeningRecordId\(''\);setProjectView\(false\);setActive\('openings'\);\}\}/);
  assert.match(main, /<OpeningsSurvey company=\{company\} session=\{session\} initialProjectId=\{openingProjectId\|\|undefined\}/);
  assert.match(main, /setProjectView\(Boolean\(openingProjectId\)\)/);
});

test('Home screen keeps member management and sign-out out of the quick cards', () => {
  assert.doesNotMatch(home, /onMembers|onSignOut|Medlemmar|Logga ut/);
  assert.match(home, /Våra Projekt/);
  assert.match(home, /Skapa Projekt/);
  assert.match(home, /Sparade beräkningar/);
});

test('Admin menu exposes company member management through the existing company panel', () => {
  assert.match(admin, /onOpenMembers/);
  assert.match(admin, /Hantera medlemmar/);
  assert.match(main, /<AdminMenu[^>]+company=\{company\}/);
  assert.match(main, /<CompanyMembersPanel company=\{company\}/);
});

test('Installed app manifest uses the Byggkalk identity', () => {
  assert.equal(manifest.name, 'Byggkalk');
  assert.equal(manifest.short_name, 'Byggkalk');
  assert.match(manifest.description, /byggföretag/i);
  assert.match(html, /apple-touch-icon[^>]+apple-touch-icon\.png/);
  assert.match(manifest.icons[0].src, /icon\.svg/);
  assert.equal(publicManifest.name, 'Byggkalk');
  assert.equal(publicManifest.icons[0].src, '/icon.svg');
  assert.deepEqual(touchIcon.subarray(0, 8), Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  assert.match(publicIcon, /linearGradient id="gold"/);
  assert.match(icon, /linearGradient id="gold"/);
  assert.match(icon, /linearGradient id="red"/);
  assert.match(icon, /viewBox="0 0 512 512"/);
});

test('Company admins can manage member roles and remove only permitted members', () => {
  assert.match(members, /updateRole/);
  assert.match(members, /removeMember/);
  assert.match(members, /member\.role !== 'owner'/);
  assert.match(members, /company\.role === 'owner'/);
});


test('iOS viewport diagnostics are opt-in, local-only and mounted across auth states', () => {
  assert.match(auth, /ViewportDiagnostics/);
  assert.match(diagnostics, /get\('bkdiag'\) === '1'/);
  assert.match(diagnostics, /visualViewport/);
  assert.match(diagnostics, /scrollY/);
  assert.match(diagnostics, /display-mode: standalone/);
  assert.doesNotMatch(diagnostics, /fetch\(|supabase|sendBeacon/);
});

const interninfo = readFileSync(new URL('./Interninfo.jsx', import.meta.url), 'utf8');
const interninfoMigration = readFileSync(new URL('../supabase/migrations/20261203050000_interninfo_company_isolation.sql', import.meta.url), 'utf8');

test('Interninfo is connected and uses company-scoped posts and personal read receipts', () => {
  assert.match(main, /<Interninfo company=\{effectiveCompany\} session=\{session\}/);
  assert.match(interninfo, /\.eq\('company_id',company\.id\)/);
  assert.match(interninfo, /interninfo_reads/);
  assert.match(interninfo, /Markera som läst/);
  assert.match(interninfo, /const canPublish=true/);
});

test('Interninfo database policies isolate company posts and personal read state', () => {
  assert.match(interninfoMigration, /enable row level security/i);
  assert.match(interninfoMigration, /private\.is_company_member\(company_id\)/);
  assert.match(interninfoMigration, /private\.can_manage_company\(company_id\)/);
  assert.match(interninfoMigration, /user_id = \(select auth\.uid\(\)\)/);
  assert.match(interninfoMigration, /interninfo-attachments/);
  assert.match(interninfoMigration, /file_size <= 15728640/);
});

test('Interninfo supports all-company and selected-user recipients with RLS-backed filtering', () => {
  assert.match(interninfo, /recipient_user_ids:recipientMode==='selected'\?selectedRecipients:\[\]/);
  assert.match(interninfo, /Välj en eller flera medlemmar/);
  const recipientMigration = readFileSync(new URL('../supabase/migrations/20261204010000_interninfo_recipients.sql', import.meta.url), 'utf8');
  assert.match(recipientMigration, /recipient_user_ids uuid\[\]/);
  assert.match(recipientMigration, /auth\.uid\(\).*any\(recipient_user_ids\)/);
  assert.match(recipientMigration, /Interninfo recipients can read attachments/);
});

test('Auth supports invite password setup and password recovery', () => {
  assert.match(auth, /auth\.updateUser\(\{ password: newPassword \}\)/);
  assert.match(auth, /resetPasswordForEmail/);
  assert.match(auth, /Välj lösenord/);
  assert.match(auth, /Glömt lösenord/);
});

test('Admin can preview the member interface without exposing admin panels', () => {
  assert.match(main, /Testa medarbetarläge/);
  assert.match(main, /effectiveCompany = memberPreview \? \{ \.\.\.company, role: 'member' \}/);
  assert.match(main, /isSuperuser&&!memberPreview/);
});

test('Interninfo attachments are uploaded into company-scoped private storage and opened with signed URLs', () => {
  assert.match(interninfo, /interninfo-attachments/);
  assert.match(interninfo, /MAX_FILE_SIZE=15\*1024\*1024/);
  assert.match(interninfo, /createSignedUrl\(file\.object_path,300\)/);
  assert.match(interninfo, /storage\.from\(BUCKET\)\.upload/);
  assert.match(interninfo, /storage\.from\(BUCKET\)\.remove/);
  assert.match(interninfoMigration, /object_path like interninfo_attachments\.company_id::text/);
  assert.match(interninfoMigration, /case[\s\S]*split_part\(name/);
});

const interninfoPush = readFileSync(new URL('../supabase/functions/interninfo-push/index.ts', import.meta.url), 'utf8');

test('Interninfo push sender allows company members and removes expired subscriptions', () => {
  assert.match(interninfoPush, /auth\.getUser\(\)/);
  assert.match(interninfoPush, /isCompanyMember/);
  assert.match(interninfoPush, /isGlobalSuperuser/);
  assert.match(interninfoPush, /VAPID_PUBLIC_KEY/);
  assert.match(interninfoPush, /VAPID_PRIVATE_KEY/);
  assert.match(interninfoPush, /status === 404 \|\| status === 410/);
  assert.match(interninfoPush, /\.eq\("company_id", body\.companyId\)/);
});

test('Interninfo feed subscribes to company-filtered realtime post changes', () => {
  assert.match(interninfo, /postgres_changes/);
  assert.match(interninfo, /company_id=eq\./);
  assert.match(interninfo, /removeChannel/);
  assert.match(interninfoMigration, /alter publication supabase_realtime add table public\.interninfo_posts/);
});

test('Interninfo attachment metadata is bound to the exact post and company', () => {
  assert.match(interninfoMigration, /interninfo_attachments\.company_id/);
  assert.match(interninfoMigration, /interninfo_attachments\.post_id/);
  assert.match(interninfoMigration, /object_path like interninfo_attachments\.company_id::text/);
  assert.match(interninfoMigration, /private\.is_company_member\(p\.company_id\)/);
});

test('Interninfo push recipients must still be active members of the company', () => {
  assert.match(interninfoPush, /from\("company_members"\)/);
  assert.match(interninfoPush, /recipientIds/);
  assert.match(interninfoPush, /\.in\("user_id", recipientIds\)/);
});

test('Interninfo device push settings are isolated by company', () => {
  assert.match(interninfo, /\.eq\('company_id',company\.id\).*\.eq\('user_id',session\.user\.id\)/s);
  assert.match(interninfo, /otherRows/);
  assert.match(interninfo, /window\.location\.assign\(data\.signedUrl\)/);
});


test('PWA service worker is registered globally and refreshed on app focus', () => {
  const auth = readFileSync(new URL('./AuthGate.jsx', import.meta.url), 'utf8');
  assert.match(auth, /navigator\.serviceWorker\.register\('\/sw\.js'/);
  assert.match(auth, /updateViaCache: 'none'/);
  assert.match(auth, /registration\.update\(\)/);
  assert.match(auth, /addEventListener\('focus', refresh\)/);
});


test('Signed-in users can change only their own password from the app header', () => {
  assert.match(main, /onChangePassword/);
  assert.match(main, /Byt lösenord/);
  assert.match(auth, /changeOwnPassword/);
  assert.match(auth, /auth\.updateUser\(\{ password: newPassword \}\)/);
  assert.match(auth, /changePasswordError/);
  assert.match(auth, /Lösenorden stämmer inte överens/);
  assert.match(auth, /Lösenordet måste innehålla minst 8 tecken/);
  assert.match(auth, /setShowPasswordChange\(true\)/);
});


test('Superuser panel isolates render failures and keeps a visible recovery path', () => {
  const panel = readFileSync(new URL('./SuperuserPanel.jsx', import.meta.url), 'utf8');
  assert.match(panel, /class SuperuserPanel extends React\.Component/);
  assert.match(panel, /static getDerivedStateFromError/);
  assert.match(panel, /componentDidCatch/);
  assert.match(panel, /Superuser kunde inte visas/);
  assert.match(panel, /Försök igen/);
  assert.match(panel, /SuperuserPanelContent/);
});


test('Home cards follow the approved two-column order and keep archive actions last', () => {
  const orderedTitles = [
    'Materialåtgång', 'Fönster & dörrar', 'Reglar, stomme & panel', 'Takberäkning',
    'Staket', 'Fasad & panel', 'Trall', 'Smyg & foder',
  ];
  const positions = orderedTitles.map(title => home.indexOf(`'${title}'`));
  assert.ok(positions.every(position => position >= 0));
  assert.deepEqual([...positions].sort((a, b) => a - b), positions);
  assert.ok(home.indexOf('Våra Projekt') > positions.at(-1));
  assert.ok(home.indexOf('Sparade beräkningar') > home.indexOf('Våra Projekt'));
});

 
test('Expired or rejected invite and recovery links show a clear recovery message', () => {
  assert.match(auth, /error_code.*otp_expired/);
  assert.match(auth, /Länken har gått ut eller redan använts/);
  assert.match(auth, /Länken kunde inte verifieras/);
  assert.match(auth, /authLinkError && <p className="auth-error" role="alert">/);
});


test('Company membership role management cannot rewrite membership identity or company ownership', () => {
  const rolePrivileges = readFileSync(new URL('../supabase/migrations/20261203040000_company_members_minimum_privileges.sql', import.meta.url), 'utf8');
  assert.match(rolePrivileges, /revoke update on table public\.company_members from authenticated/i);
  assert.match(rolePrivileges, /grant update \(role\) on table public\.company_members to authenticated/i);
  assert.doesNotMatch(rolePrivileges, /grant update on table public\.company_members to authenticated/i);
});


test('Home cards retain a compact two-column layout at normal phone widths', () => {
  const compactRules = homeStyles.slice(homeStyles.lastIndexOf('/* ByggKalk startsida:'));
  assert.match(compactRules, /\.home-grid\s*\{[^}]*grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)/);
  assert.match(compactRules, /\.home-card\s*\{[^}]*min-height:\s*112px/);
  assert.match(compactRules, /\.home-card-icon svg\s*\{[^}]*width:\s*17px/);
  assert.match(compactRules, /@media\s*\(max-width:\s*520px\)[\s\S]*?\.home-grid\s*\{[^}]*repeat\(2/);
  assert.match(compactRules, /@media\s*\(max-width:\s*350px\)[\s\S]*?\.home-grid\s*\{[^}]*1fr/);
});


test('Company membership creation remains server-side', () => {
  const rolePrivileges = readFileSync(new URL('../supabase/migrations/20261203040000_company_members_minimum_privileges.sql', import.meta.url), 'utf8');
  assert.doesNotMatch(rolePrivileges, /grant insert on table public\\.company_members to authenticated/i);
});

 
test('Interninfo unread count is shown in the account menu and refreshed for the signed-in member', () => {
  assert.doesNotMatch(home, /home-interninfo/);
  assert.match(main, /account-menu-count/);
  assert.match(main, /refreshUnreadInterninfo/);
  assert.match(main, /interninfo-home-/);
  assert.match(main, /filter\(post=>isInterninfoRecipient\(post,session\.user\.id,isSuperuser\)\)/);
});

test('Interninfo admin can inspect recipient read receipts while members only read their own', () => {
  assert.match(interninfo, /readReceipts/);
  assert.match(interninfo, /har läst/);
  assert.match(interninfo, /Inte läst/);
  assert.match(interninfo, /interninfo-recipient-toggle/);
  assert.match(interninfo, /const receiptQuery=supabase\.from\('interninfo_reads'\)\.select\('post_id,user_id,read_at'\)\.in\('post_id',ids\)/);
  assert.match(interninfo, /filter\(r=>r\.user_id===session\.user\.id\)/);
  assert.match(interninfo, /post\.author_id===session\.user\.id/);
});

 
const interninfoAdminReceiptMigration = readFileSync(new URL('../supabase/migrations/20261204190000_interninfo_admin_read_receipts.sql', import.meta.url), 'utf8');

test('Interninfo admin read receipts are protected by company-admin RLS', () => {
  assert.match(interninfoAdminReceiptMigration, /private\.can_manage_company\(p\.company_id\)/);
  assert.match(interninfoAdminReceiptMigration, /for select/i);
  assert.match(interninfo, /setReadReceipts\(receipts\)/);
});


test('Staket and Fasad & panel open as separate fixed calculation modes', () => {
  assert.match(home, /\['fence','Staket',[\s\S]*?'fence'\]/);
  assert.match(home, /\['fence','Fasad & panel',[\s\S]*?'cladding'\]/);
  assert.match(fenceCalculator, /const mode=initialMode==='cladding'\?'cladding':'fence'/);
  assert.match(fenceCalculator, /<h2>Indata<\/h2>/);
  assert.doesNotMatch(fenceCalculator, /Välj beräkning|setMode\('fence'\)|setMode\('cladding'\)/);
  assert.match(fenceCalculator, /calculateFence\(fence\)/);
  assert.match(fenceCalculator, /calculateBoardAndBatten\(wall\)/);
  assert.match(fenceCalculator, /SaveDestinationPanel/);
  assert.match(fenceCalculator, /SaveDestinationPanel/);
});


test('Calculator changes clear the previous project selection', () => {
  assert.match(main, /const changeActiveTool=id=>\{setReturnToProjectAfterEdit\(false\);setSelectedProjectId\(''\);setProjectSaveStatus\(''\);setSavedProjectSaveKey\(''\);setEditingCalculationId\(''\);setTitle\(''\);setActive\(id\);\}/);
  assert.match(main, /changeActiveTool\(t\[0\]\)/);
  assert.ok(main.includes('changeActiveTool(id)'));
});

test('Projects created in the project archive refresh calculator project choices', () => {
  assert.match(main, /onProjectsChanged=\{async\(\)=>\{const rows=await listProjects\(company\.id\);setSavedProjects\(rows\|\|\[\]\);\}\}/);
  assert.match(projectWorkspace, /onProjectsChanged\?\.\(\)/);
});


test('Staket and Fasad & panel use the shared save flow with or without a project', () => {
  assert.match(fenceCalculator, /projects=\[\],onSaveCalculation/);
  assert.match(fenceCalculator, /SaveDestinationPanel/);
  assert.match(fenceCalculator, /SaveDestinationPanel/);
  assert.match(fenceCalculator, /SaveDestinationPanel/);
  assert.match(fenceCalculator, /onSaveToProject/);
  assert.match(main, /const saveFenceCalculation=async/);
  assert.match(main, /calculation_type:'fence'/);
  assert.match(main, /onSaveCalculation=\{saveFenceCalculation\}/);
  assert.match(main, /project_id:targetProjectId\|\|null/);
});

test('Project-linked calculations are excluded from the standalone saved calculations archive', () => {
  assert.match(main, /savedVisible=saved\.filter\(item=>!item\.projectId&&/);
  assert.match(main, /saved:saved\.filter\(item=>!item\.projectId\)\.map/);
  assert.match(main, /saved\.filter\(item=>!item\.projectId\)\.length/);
  assert.match(main, /project_id:targetProjectId\|\|null/);
});

test('Project overview shows calculation types, counts and latest activity', () => {
  assert.match(projectWorkspace, /projectStats/);
  assert.match(projectWorkspace, /build_saved_calculations/);
  assert.match(projectWorkspace, /Senast ändrat/);
  assert.match(projectWorkspace, /beräkning/);
  assert.match(projectStyles, /\.project-list-main/);
});


test('Saved calculations archive exposes PDF but not technical JSON export', () => {
  assert.match(main, /onClick=\{exportSavedPdf\}/);
  assert.doesNotMatch(main, /Exportera JSON/);
  assert.doesNotMatch(main, /byggkalkyl-sparade-berakningar\.json/);
});


test('Project calculation summaries use shared Swedish labels and only explicit selected dimensions', () => {
  assert.ok(projectWorkspace.includes('buildCalculationResultCards(item)'));
  assert.ok(calculationResultCards.includes("totalExcelPieces:'Antal längder'"));
  assert.ok(calculationResultCards.includes("totalStandingStuds:'Antal stående reglar'"));
  assert.ok(calculationResultCards.includes('export function buildDimensionCards'));
  assert.ok(calculationResultCards.includes("if(type==='trall')return card('Tralldimension',[input.dimension])"));
  assert.ok(calculationResultCards.includes("if(type==='wall')"));
  assert.ok(calculationResultCards.includes("if(type==='fence')"));
  assert.ok(calculationResultCards.includes("if(type==='trim'||type==='openings')"));
  assert.equal(calculationResultCards.includes('function collect('), false);
  assert.ok(calculationResultCards.includes('export function removeDuplicateDimensionCards'));
  assert.ok(calculationResultCards.includes('Array.isArray(entry)?entry:[entry?.label,entry?.value]'));
  assert.ok(main.includes('buildDimensionCards(d,result,active)'));
  assert.ok(projectWorkspace.includes('buildDimensionCards(item.input_values||{},item.result_values||{},item.calculation_type)'));
  assert.ok(projectWorkspace.includes('removeDuplicateDimensionCards('));
  assert.ok(fenceCalculator.includes("buildDimensionCards({mode,...d},result,'fence')"));
});


test('Project workspace initializes document upload busy state before rendering an opened project', () => {
  assert.match(projectWorkspace, /\[documentBusy,setDocumentBusy\]=useState\(false\)/);
  assert.match(projectWorkspace, /documentBusy\?/);
  assert.match(projectWorkspace, /setDocumentBusy\(true\)/);
});

test('Project workspace supports private project documents and drawing files', () => {
  assert.match(projectWorkspace, /listProjectDocuments/);
  assert.match(projectWorkspace, /saveProjectDocument/);
  assert.match(projectWorkspace, /accept="[^"]*\.pdf/);
  assert.match(projectWorkspace, /Ritningar och dokument/);
  assert.match(projectWorkspace, /aria-label=\{'Öppna '\+document\.file_name\}/);
  assert.match(projectWorkspace, /Tryck för att öppna/);
  assert.match(projectWorkspace, /Byt namn/);
  assert.match(projectWorkspace, /getProjectDocumentDownloadUrl/);
  assert.match(projectWorkspace, /title="Ta bort" aria-label="Ta bort fil"/);
  assert.match(projectWorkspace, /title="Ladda ned" aria-label="Ladda ned fil"/);
  assert.match(projectStore, /project-documents/);
  assert.match(projectStore, /createSignedUrl/);
});

test('Saved calculations PDF uses Swedish labels and formatted values', () => {
  assert.match(main, /saved:saved\.filter\(item=>!item\.projectId\)\.map/);
  assert.match(pdfExport, /export async function downloadSavedCalculationsPdf/);
  assert.match(pdfExport, /buildCalculationResultCards\(calculation\)/);
  assert.match(pdfExport, /buildDimensionCards\(calculation\.input_values,calculation\.result_values,item\.tool\)/);
  assert.doesNotMatch(pdfExport, /flatten\(inputData\)/);
  assert.doesNotMatch(pdfExport, /Indata \/ /);
  assert.match(pdfExport, /resultCards\.map\(card=>\[card\.label,card\.value\]\)/);
});

test('Saved-calculation PDF does not expose untranslated technical field names', () => {
  assert.match(pdfExport, /const pdfLabel = key => pdfLabels\[key\] \|\| 'Övrig uppgift'/);
  assert.match(pdfExport, /thicknessMm:'Tjocklek'/);
  assert.match(pdfExport, /totalPurchaseCount:'Totalt inköpsantal'/);
  assert.match(pdfExport, /translatedValues/);
});


test('Home card hover feedback is limited to mouse and trackpad devices', () => {
  assert.match(homeStyles, /@media \(hover: hover\) and \(pointer: fine\)\s*\{\.home-card:hover/);
});

test('Project document picker keeps a transparent full-size input over the upload control', () => {
  assert.match(projectWorkspace, /className="project-document-file-input" type="file"/);
  assert.doesNotMatch(projectWorkspace, /project-document-upload[^\n]*<input[^>]*hidden/);
  assert.match(projectStyles, /\.project-document-upload\{position:relative;overflow:hidden;isolation:isolate\}/);
  assert.match(projectStyles, /\.project-document-file-input\{position:absolute;inset:0;width:100%;height:100%;opacity:0/);
});

test('PDF export fetches the latest company logo path from the company record', () => {
  assert.match(pdfExport, /\.from\('companies'\)[\s\S]*\.select\('logo_path'\)[\s\S]*\.eq\('id', companyId\)/);
  assert.match(pdfExport, /company\.logo_path/);
  assert.doesNotMatch(pdfExport, /getCompanyLogoDataUrl\(companyId,companyLogoPath\)[\s\S]*logoPath\.replace/);
});

test('PDFs use the current company logo in the header and the ByggKalk mark in the footer', () => {
  assert.match(superuserPanel, /companyId\+'\/logo-'\+Date\.now\(\)/);
  assert.match(pdfExport, /pdf\.addImage\(BYGGKALK_PDF_MARK, 'JPEG', pageWidth - 30, 279, 14, 14\)/);
  assert.match(pdfExport, /addByggKalkPdfFooter\(pdf\)/);
  assert.match(projectWorkspace, /getCompanyLogoDataUrl\(company\.id,company\.logo_path\)/);
  assert.match(projectWorkspace, /addByggKalkPdfFooter\(pdf\)/);
  assert.match(openingsSurvey, /getCompanyLogoDataUrl\(company\?\.id,companyDetails\.logo_path\)/);
  assert.match(openingsSurvey, /addByggKalkPdfFooter\(pdf\)/);
  assert.doesNotMatch(openingsSurvey, /pdf\.addImage\(BYGGKALK_PDF_MARK/);
});


test('Calculation PDFs show project name as Märkning and keep calculation name separate', () => {
  assert.match(main, /marking:savedProjects\.find\(project=>project\.id===selectedProjectId\)\?\.project_number\|\|''/);
  assert.match(main, /calculationName:title\.trim\(\)/);
  assert.match(pdfExport, /\['Märkning',marking\]/);
  assert.match(pdfExport, /\['Beräkning',calculationName\]/);
  assert.match(pdfExport, /String\(marking \|\| ''\)\.trim\(\)/);
  assert.doesNotMatch(savePanel, /Märkning|onMarkingChange/);
  assert.match(pdfExport, /item\.data\?\.marking/);
  assert.match(projectWorkspace, /pdf\.text\('Märkning:',left,31\)/);
});


test('TRALL length choice is exclusive, highlights the recommendation, and feeds the selected result into PDF', () => {
  assert.match(main, /type="radio" name="trall-standard-length"/);
  assert.match(main, /checked=\{option\.boardLengthM===result\.selectedStockLengthM\}/);
  assert.match(main, /boardLength:String\(option\.boardLengthM\)/);
  assert.match(main, /trall-best-row/);
  assert.match(main, /buildCalculationResultCards\(\{calculation_type:active,input_values:d,result_values:result\}\)/);
  assert.match(main, /valdStandardlangd:\(result\?\.selectedStockLengthM\?\?input\.boardLength\?\?'–'\)\+' m'/);
  assert.match(main, /buildPurchaseRows\(active,d,result\)/);
  assert.match(main, /selectedAlternative=result\.alternatives\?\.find\(option=>Number\(option\.boardLengthM\)===Number\(result\.selectedStockLengthM\)\)/);
  assert.match(main, /spillFörValdLängd:selectedAlternative/);
  assert.doesNotMatch(main, /spillPerStandardlängd:result\.alternatives\.map/);
  assert.match(styles, /\.trall-best-row\.is-best td/);
  assert.match(styles, /\.trall-best-pill/);
});


test('Project purchase PDF uses concise selected results without dumping all input fields', () => {
  assert.match(projectWorkspace, /title\+' – Resultat'/);
  assert.match(projectWorkspace, /subtitle:'Färdiga inköpsmängder och beräkningsresultat/);
  assert.doesNotMatch(projectWorkspace, /title:'Projektuppgifter'/);
  assert.doesNotMatch(projectWorkspace, /presentation\[0\]\.rows/);
  assert.match(projectWorkspace, /title:''/);
  assert.match(projectWorkspace, /marking:project\.project_number\|\|''/);
  assert.match(projectWorkspace, /projectName:project\.name\|\|''/);
});


test('Main calculator imports the shared result-card builder before rendering calculation results', () => {
  assert.ok(main.includes("import { buildCalculationResultCards, buildDimensionCards, removeDuplicateDimensionCards, ResultMetricCards } from './CalculationResultCards.jsx';"));
  assert.ok(calculationResultCards.includes("export function removeDuplicateDimensionCards(dimensions=[],resultCards=[])"));
  assert.ok(calculationResultCards.includes('export function buildCalculationResultCards(item={})'));
  assert.ok(main.includes('buildCalculationResultCards({calculation_type:active,input_values:d,result_values:result})'));
});


test('Client render and unhandled JavaScript errors are shown locally instead of a silent black screen', () => {
  const diagnostics = readFileSync(new URL('./RuntimeErrorDiagnostics.jsx', import.meta.url), 'utf8');
  assert.match(main, /RuntimeErrorMonitor, \{ RuntimeErrorBoundary \} from '\.\/RuntimeErrorDiagnostics\.jsx'/);
  assert.match(main, /<RuntimeErrorMonitor><RuntimeErrorBoundary><AuthGate>/);
  assert.match(diagnostics, /static getDerivedStateFromError/);
  assert.match(diagnostics, /window\.addEventListener\('error'/);
  assert.match(diagnostics, /window\.addEventListener\('unhandledrejection'/);
  assert.match(diagnostics, /ByggKalk – klientfel/);
  assert.doesNotMatch(diagnostics, /fetch\(|sendBeacon|localStorage|sessionStorage/);
});


test('Wall structural timber is hidden at zero and shown in the shared result cards when nonzero', () => {
  assert.match(calculationResultCards, /\(result\.structureLpm\?\.rows\|\|\[\]\)\.filter\(row=>Number\(row\.lpm\)>0\|\|Number\(row\.withWasteLpm\)>0\|\|Number\(row\.purchaseCount\)>0\)/);
  assert.match(calculationResultCards, /row\.label\+' – löpmeter inklusive spill'/);
  assert.match(calculationResultCards, /row\.label\+' – inköp'/);
  assert.doesNotMatch(main, /Syll, hammarband och bärlina – separat mängd/);
});

const createProjectWorkspace = readFileSync(new URL('./CreateProjectWorkspace.jsx', import.meta.url), 'utf8');

test('new project creation is centralized and assigns multiple existing company members', () => {
  assert.match(home, /Skapa Projekt/);
  assert.match(createProjectWorkspace, /saveProject/);
  assert.match(createProjectWorkspace, /addProjectMember/);
  assert.match(createProjectWorkspace, /selectedMembers/);
  assert.match(createProjectWorkspace, /company-list-members/);
  assert.doesNotMatch(projectWorkspace, /import ProjectCreationFields|<ProjectCreationFields|className="project-create"/);
  assert.match(projectWorkspace, /Våra Projekt/);
  assert.doesNotMatch(savePanel, /Skapa nytt projekt|onCreateProject|newProject/);
  assert.match(main, /<CreateProjectWorkspace/);
});

test('project creation labels the existing project-number field as marking', () => {
  const projectFields = readFileSync(new URL('./ProjectCreationFields.jsx', import.meta.url), 'utf8');
  assert.match(projectFields, /Märkning \(frivilligt\)/);
  assert.doesNotMatch(projectFields, /Projektnummer/);
});


test('planned project start date save button uses the edited value and confirms database updates', () => {
  const workspace = readFileSync(new URL('./ProjectsWorkspace.jsx', import.meta.url), 'utf8');
  const store = readFileSync(new URL('./projectStore.js', import.meta.url), 'utf8');
  assert.match(workspace, /type="submit" className="primary-btn"/);
  assert.match(workspace, /!startDateDraft\|\|startDateDraft===/);
  assert.match(store, /\.select\('id,start_date,status'\)\.maybeSingle\(\)/);
  assert.match(store, /if \(!data\) throw new Error\('Startdatumet sparades inte/);
});


test('project list cards display the saved project start date', () => {
  const workspace = readFileSync(new URL('./ProjectsWorkspace.jsx', import.meta.url), 'utf8');
  assert.match(workspace, /Startdatum \{startDate\}/);
  assert.match(workspace, /p\.start_date\?new Date\(p\.start_date\+'T00:00:00'\)\.toLocaleDateString\('sv-SE'\)/);
});


test('creator is optional and appears in the same project member selection as other company members', () => {
  const workspace = readFileSync(new URL('./CreateProjectWorkspace.jsx', import.meta.url), 'utf8');
  assert.match(workspace, /companyMembers\.map\(member/);
  assert.match(workspace, /member\.user_id===session\.user\.id\?' \(du\)'/);
  assert.match(workspace, /selectedMembers\.includes\(member\.user_id\)/);
  assert.match(workspace, /toggleMember\(member\.user_id\)/);
  assert.doesNotMatch(workspace, /Du är redan med i projektet/);
});


test('project creation saves selected company members after the project is created', () => {
  const workspace = readFileSync(new URL('./CreateProjectWorkspace.jsx', import.meta.url), 'utf8');
  assert.match(workspace, /for\(const userId of selectedMembers\)/);
  assert.match(workspace, /await addProjectMember/);
  assert.match(workspace, /Försök spara medarbetare igen/);
});

test('planned project start-date save provides visible saving and success feedback', () => {
  const workspace = readFileSync(new URL('./ProjectsWorkspace.jsx', import.meta.url), 'utf8');
  assert.match(workspace, /busy\?'Sparar…'/);
  assert.match(workspace, /Startdatum sparat/);
  assert.match(workspace, /Startdatumet har uppdaterats och sparats/);
  assert.match(workspace, /project-start-date-success/);
});


test('project creation includes an optional planned end date and persists it through the shared project store', () => {
  const projectFields = readFileSync(new URL('./ProjectCreationFields.jsx', import.meta.url), 'utf8');
  assert.match(projectFields, /planned_end_date/);
  assert.match(projectFields, /Planerat slutdatum/);
  assert.match(projectFields, /min=\{value\?\.start_date/);
  assert.match(projectStore, /planned_end_date: plannedEndDate/);
  assert.match(projectStore, /Planerat slutdatum kan inte vara före startdatum/);
});

test('Project Overview is placed directly below Our Projects and reads existing project data',()=>{
 assert.ok(home.indexOf('Våra Projekt')<home.indexOf('Projektöverblick'));
 assert.match(home,/onProjectOverview/);
 assert.match(main,/ProjectOverviewWorkspace/);
 const overview=readFileSync(new URL('./ProjectOverviewWorkspace.jsx',import.meta.url),'utf8');
 assert.match(overview,/listProjects\(company\.id\)/);
 assert.match(overview,/project_members/);
 assert.match(overview,/planned_end_date/);
 assert.match(overview,/landscape/);
});


test('planned project end date can be edited in the existing project detail view', () => {
 assert.match(projectWorkspace, /Planerat slutdatum/);
 assert.match(projectWorkspace, /updatePlannedProjectEndDate/);
 assert.match(projectStore, /export async function updatePlannedProjectEndDate/);
});


test('Project Overview supports a selectable start month and custom month range with dynamic timeline',()=>{
 const overview=readFileSync(new URL('./ProjectOverviewWorkspace.jsx',import.meta.url),'utf8');
 assert.match(overview,/type="month"/);assert.match(overview,/type="number"/);assert.match(overview,/min="1"/);assert.match(overview,/Array.from\(\{length:period\}/);assert.match(overview,/project-overview-timeline-scroll/);assert.match(overview,/setStartMonth\(monthKey\(new Date\(\)\)\)/);
});
test('Project Overview opens the exact selected project in the existing project workspace',()=>{
 assert.match(main,/projectOverviewSelectedId/);assert.match(main,/onOpenProject=\{id=>\{setProjectOverviewSelectedId\(id\)/);
 const workspace=readFileSync(new URL('./ProjectsWorkspace.jsx',import.meta.url),'utf8');assert.match(workspace,/initialProjectId/);assert.match(workspace,/open\(initialProjectId\)/);
});


test('Project Overview also displays projects without a planned end date and shows them through the selected period',()=>{
 const overview=readFileSync(new URL('./ProjectOverviewWorkspace.jsx',import.meta.url),'utf8');
 assert.match(overview,/!projectEndDate\(p\)\|\|dateValue\(projectEndDate\(p\)\)>=start/);
 assert.match(overview,/endDate\?dateValue\(endDate\)\.getTime\(\)\+86400000:end\.getTime\(\)/);
 assert.match(overview,/Slutdatum saknas/);
});


test('Project Overview provides a 14-day view while preserving the month overview and Today navigation',()=>{ const overview=readFileSync(new URL('./ProjectOverviewWorkspace.jsx',import.meta.url),'utf8'); assert.match(overview,/showFortnight/);assert.match(overview,/14 dagar/);assert.match(overview,/Månadsöverblick/);assert.match(overview,/length:14/);assert.match(overview,/addDays\(start,n\*14\)/);assert.match(overview,/const goToday=/); });
test('Project Overview PDF uses the company logo in the landscape header and the ByggKalk mark in the footer',()=>{ const overview=readFileSync(new URL('./ProjectOverviewWorkspace.jsx',import.meta.url),'utf8'); assert.match(overview,/getCompanyLogoDataUrl\(company\.id/);assert.match(overview,/pdf\.addImage\(companyLogo/);assert.match(overview,/BYGGKALK_PDF_MARK/);assert.match(overview,/orientation:'landscape'/); });


test('project cards show the assigned teammates by name', () => {
  const workspace = readFileSync(new URL('./ProjectsWorkspace.jsx', import.meta.url), 'utf8');
  const styles = readFileSync(new URL('./projects.css', import.meta.url), 'utf8');
  assert.match(workspace, /const assignedMembers=projectMemberships\.filter\(member=>member\.project_id===p\.id&&!isGlobalSuperuserUser\(member\.user_id\)\)/);
  assert.match(workspace, /assignedMembers\.map\(member=>/);
  assert.match(workspace, /memberName\(member\.user_id\)/);
  assert.match(workspace, /Tilldelade:/);
  assert.match(styles, /\.project-card-members/);
  assert.match(styles, /\.project-card-member-avatar/);
});


test('Project Overview shows assigned teammates as clear name chips and keeps timeline rows aligned',()=>{
 const overview=readFileSync(new URL('./ProjectOverviewWorkspace.jsx',import.meta.url),'utf8');
 const styles=readFileSync(new URL('./projects.css',import.meta.url),'utf8');
 assert.match(overview,/project-card-members project-overview-members/);
 assert.match(overview,/project-card-member-avatar/);
 assert.match(overview,/Ansvariga:/);
 assert.match(overview,/Inga medarbetare tilldelade/);
 assert.match(overview,/height:Math\.max\(108,80\+Math\.ceil\(Math\.max\(1,memberNames\(p\)\.length\)\/2\)\*32\)\+'px'/);
 assert.match(styles,/\.project-overview-members \.project-card-member/);
});
