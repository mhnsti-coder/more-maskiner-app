# Samlad testplan – ByggKalk 0.9.5

Denna plan gäller arbetsgrenen för ByggKalk och den samlade Vercel Preview som skapas när Hobby-kvotens spärr har släppt. Den ersätter äldre checklistor som felaktigt markerade redan byggda funktioner som ej implementerade eller bad om att upprepa manuellt godkända kalkyltester.

## 1. Vad som redan är manuellt kontrollerat – upprepa inte utan konkret skäl

- **Takberäkning:** båda inmatningssätten och samtliga tre takpannetyper har jämförts med Excel i dokumenterade testfall.
- **Trall:** samtliga tre dimensioner, fem alternativa brädlängder och separat angiven area har kontrollerats mot Excel.
- **Smyg & foder:** flera fönsterrader med olika foderdimensioner samt dörrrad har kontrollerats mot Excel.
- **Materialåtgång:** ohyvlat virke, skivmaterial, puts och skalblock har kontrollerats mot Excel.
- **Staket & panel:** användaren har uttryckligen bekräftat att funktionen redan är testad.
- **Reglar/stomme:** väggetiketter, c/c-arv, regelpositioner och Excelberäkning har tidigare kontrollerats. Den senare ändringen för syll/hammarband/bärlina har automatiska regressionstester men väntar på visuell Preview-kontroll.

## 2. Preview-identitet och grundfunktion

- [ ] Bekräfta att Preview visar den samlade senaste arbetsgrens-HEAD och inte en äldre deployment.
- [ ] Kontrollera att URL är användarens redan valda stabila Preview-origin.
- [ ] Kontrollera startsida, navigering, sidomeny och att kubik, procent och leverantörsjämförelse inte visas som aktiva verktyg.
- [ ] Öppna på desktop och iPhone; kontrollera att appen startar utan blockerande fel.
- [ ] Kontrollera att versionsinformationen visar rätt produktversion.

## 3. Reglar, stomme och panel – nya ändringar

- [ ] Lägg till flera väggar och kontrollera att väggnumreringen är Vägg 1, Vägg 2 osv.
- [ ] Kontrollera att ny vägg ärver föregående c/c-val.
- [ ] Kontrollera syll per vägg: vald/avvald och löpmeter från väggens längd.
- [ ] Kontrollera hammarband per vägg: ja/nej och löpmeter från respektive vägglängd.
- [ ] Kontrollera bärlina per vägg: ja/nej och löpmeter från respektive vägglängd.
- [ ] Kontrollera summering av syll, hammarband och bärlina var för sig.
- [ ] Kontrollera inköpslängder, spill, antal per material och totalsumman.
- [ ] Kontrollera att resultatet sparas, öppnas igen och kommer med i utskrift/PDF.
- [ ] Kontrollera att kompletterande virke fortfarande fungerar separat.

## 4. Inloggning, företag och roller

- [ ] Logga in med ett testkonto och öppna rätt företag.
- [ ] Testa glömt lösenord och återställningslänk.
- [ ] Testa inbjudan till ny e-postadress och flödet där mottagaren väljer lösenord.
- [ ] Testa att bjuda in en befintlig användare till ytterligare företag.
- [ ] Kontrollera rollerna owner, admin och member samt vem som får bjuda in administratörer.
- [ ] Kontrollera att företag A inte kan läsa, ändra eller ta bort företag B:s projekt, bilder, kalkyler eller Interninfo.
- [ ] Testa utloggning, inloggning igen och byte mellan företag.

## 5. Interninfo och push

- [ ] Kontrollera att företagsmedlemmar kan läsa företagsgemensamma inlägg.
- [ ] Kontrollera att owner/admin kan publicera och att member inte kan publicera.
- [ ] Testa riktat inlägg till utvalda medlemmar: bara författaren och avsedda mottagare ska kunna läsa inlägget och dess bilagor.
- [ ] Kontrollera att mottagare som inte valts inte kan läsa via direkt URL eller Storage-objekt.
- [ ] Kontrollera läskvitton.
- [ ] Testa bilagor: PDF, bild, Office-fil och textfil; kontrollera gränsen 15 MB och max 8 bilagor.
- [ ] Kontrollera att push bara går till medlemmar som får läsa det aktuella inlägget och att avsändaren inte får sin egen notis.
- [ ] Kontrollera att borttagning av inlägg städar bilagemetadata och objekt utan att lämna kvar filer.

## 6. Superuser och närvaro

- [ ] Kontrollera att endast global Superuser ser superuser-panelen.
- [ ] Kontrollera användar-/företagsadministration och revisionslogg.
- [ ] Kontrollera att närvarolistan visar aktiva sessioner med korrekt företag och senaste aktivitet.
- [ ] Kontrollera heartbeat, flera sessioner för samma användare och explicit utloggning.
- [ ] Kontrollera att vanliga företagsroller inte kan läsa eller manipulera närvarodata.

## 7. Projektarkiv och fasaddokumentation

- [ ] Skapa ett projekt med namn, kund, adress och anteckning.
- [ ] Ladda upp fasadbild från kamera och bildbibliotek.
- [ ] Kontrollera signerad bildvisning efter omladdning och när projektet öppnas igen.
- [ ] Skapa fönster-/dörrmarkeringar med modulmått i mm.
- [ ] Kontrollera markeringarnas position, numrering, anteckningar och sammanställning.
- [ ] Testa JPEG, PNG, WebP och HEIC på fysisk iPhone.
- [ ] Ta bort markering, fasadbild och testprojekt; kontrollera både databaspost och Storage-fil.
- [ ] Kontrollera utskrift/PDF på desktop och iPhone.
- [ ] Säkerställ att äldre lokala IndexedDB-dokumentationer fortfarande kan öppnas/exporteras; radera inte gammal lokal data.

## 8. PWA, service worker och iPhone

- [ ] Installera/öppna ByggKalk som PWA på fysisk iPhone.
- [ ] Kontrollera att en ny appversion kan hämtas utan att byta origin eller radera lokal data.
- [ ] Kontrollera uppdateringsflödet för service worker och cache.
- [ ] Kontrollera zoom, scrollning, tangentbord och att knappar inte hamnar bakom skärmens nederkant.
- [ ] Använd `?bkdiag=1` vid behov för lokal viewportdiagnostik.
- [ ] Kontrollera foto, filval, markeringar, sparade beräkningar och PDF i fristående läge.

## 8A. Konto och lösenord

- [ ] Bjud in en helt ny e-postadress och kontrollera att inbjudningsmailet kommer fram.
- [ ] Öppna inbjudningslänken på samma Preview-origin och välj lösenord två gånger.
- [ ] Kontrollera att felaktig lösenordsbekräftelse och lösenord under 8 tecken stoppas.
- [ ] Logga in med det valda lösenordet.
- [ ] Använd ”Glömt lösenord?” och kontrollera återställningslänken.
- [ ] Som inloggad användare öppna ”Byt lösenord”, spara ett nytt lösenord och verifiera att det nya fungerar.
- [ ] Kontrollera att lösenordsbyte inte loggar ut användaren oväntat och att felmeddelanden visas begripligt.

## 9. Säkerhets- och driftskontroller

- [ ] Kontrollera Auth-inställning för skydd mot läckta lösenord.
- [ ] Granska EXECUTE-behörighet för SECURITY DEFINER-funktionerna `is_superuser()` och `record_superuser_audit(...)`.
- [ ] Bekräfta att privata superuser-tabeller endast är åtkomliga via avsedd serverroll.
- [ ] Granska `pg_net` i public schema.
- [ ] Bedöm saknade FK-index utifrån verkliga frågor och queryplaner.
- [ ] Radera inte rapporterat oanvända index utan beroende- och prestandakontroll.
- [ ] Inventera äldre MÖRE Storage-buckets och Edge Functions innan eventuell avveckling.

## 10. Godkännandekriterier

- Preview motsvarar aktuell arbetsgrens-HEAD.
- Nya väggval, Interninfo, superuser och inbjudningsflöde fungerar i Preview.
- Företagsisolering och roller fungerar med separata konton.
- PWA uppdateras utan att förlora användarens lokala data eller session.
- Inga blockerande fel på desktop eller fysisk iPhone.
- CI, Vercel-build och manuell funktionstest redovisas som tre separata verifieringsnivåer.

**Viktigt:** Godkänd GitHub Actions CI är inte samma sak som godkänd Vercel-build, och inget av dem ersätter manuell kontroll. Ingen produktionspublicering ingår i denna testplan.


## 2A. Startsida – ändring som väntar på samlad Preview

- [ ] Kontrollera att korten visas i ordningen Materialåtgång / Fönster & dörrar, Reglar/stomme/panel / Takberäkning, Staket / Fasad & panel, Trall / Smyg & foder.
- [ ] Kontrollera att Projektarkiv och Sparade beräkningar ligger sist.
- [ ] Kontrollera tvåkolumnslayout, mindre ikoner och kompaktare kort på desktop och iPhone.
- [ ] Kontrollera att texten är läsbar och samtliga kort har fungerande, tydliga klickytor även på smal mobil.


## 2B. Behörighet för medlemsroller – ny kontroll

- [ ] Verifiera att authenticated endast har UPDATE-behörighet på kolumnen `role` i `company_members`, inte på `user_id` eller `company_id`.
- [ ] Kör regressionstestet för den korrigerade migrationen `20261203040000_company_members_minimum_privileges.sql`.
- [ ] Testa med owner- och admin-konton att tillåtna rolländringar fungerar och att direkt ändring av medlemsidentitet/företagskoppling nekas.
- [ ] Tillämpa inte migrationen i live-Supabase utan separat uttryckligt godkännande.


## Samlad förberedelse – kontrollpunkt 2026-12-04

Förberedda commits ovanpå aktuell arbetsgrens-HEAD `cd5c899987aaf2d60bbb2a31b1a5acf11af311d1`:
- `96f3de8b940511b875c1aede95f583dd7173f350`: startsidans ordning, kompakt tvåkolumnslayout och regressionstest.
- `3e7aceecd33de7b42efd64ec1c2ee1c08872b203`: uppdaterad status, överlämning och testplan.
- `8dea3a274fb7e2bb99931f20e8adc33229e456ec`: felmeddelande för utgångna/ogiltiga inbjudnings- och återställningslänkar.
- `571988865084ac2db580b0ad043a1e1d2bef23c1`: migration som begränsar medlemsuppdateringar till rollkolumnen samt regressionstest.
- `9aa29634678b989eb78555596cf101648893767c`: kompletterande regressionstest för startsidans CSS-kaskad och mobilens tvåkolumnslayout.
- Senaste dokumentationsuppdatering följer i committen efter ovan.

Statiska kontrolluttryck för kortordning, CSS-layout, lösenordslänkfel och rollkolumnens databasprivilegier har körts mot förberedda filer och passerat. Detta ersätter inte `npm test`, produktionsbygge eller verkliga Supabase-/Preview-tester.


## Behörighetskontroll – förtydligande 2026-12-04

- Live-Supabase ACL verifierad med read-only SQL: `authenticated` har SELECT och DELETE på `company_members`, saknar tabellomfattande INSERT/UPDATE och har UPDATE endast på kolumnen `role`. UPDATE saknas för `user_id` och `company_id`.
- Live migration history innehåller inte `20261203040000_company_members_minimum_privileges`; den väntande arbetsgrensmigrationen är alltså ännu inte applicerad.
- Arbetsgrensmigrationen är nu korrigerad i källan: klienten får endast uppdatera `role`. Medlemskap skapas via den autentiserade Edge Functionen med serverroll. RLS-policyn fortsätter skydda ägarrollen och admin-gränserna.
- Testfilerna innehåller statiska regressionstester för rollkolumn, frånvaro av klient-INSERT och startsidans mobil-CSS. Testerna är ännu inte körda via CI på de fristående förberedda commitsen.
- Senaste förberedda commitkedja slutar på `bd10d2e57cbc8d8444c42a64dc144b137370e671`. Arbetsgrensrefen är fortfarande `cd5c899987aaf2d60bbb2a31b1a5acf11af311d1`.


## Migration history – release blockering

Read-only-jämförelse mellan migrationsfilerna på arbetsgrenen och Supabase remote migration history visar att flera logiska migrationer har olika versions-ID i filnamn respektive remote history. Exempel: global superuser foundation, Interninfo company isolation, superuser service access, Interninfo recipients och superuser presence. Därför får inga väntande migrationsfiler köras via CLI eller appliceras manuellt innan varje fil har mappats mot remote-versionen och SQL-innehållet jämförts. Kontrollera särskilt om en redan applicerad migration skulle köras en gång till under nytt versions-ID. Inga migrationer har applicerats i denna kontroll.


## Mottagarstyrning för Interninfo – komplettering 2026-12-04

- Ny separat migration `20261204110000_interninfo_read_receipts_recipient_select.sql` kompletterar SELECT-policyn för läskvitton. Den behåller kravet att användaren bara ser egna kvitton och lägger till en uttrycklig kontroll att användaren får läsa det kopplade inlägget: författare, företagsinlägg till alla eller uttryckligen vald mottagare.
- Befintlig migration för mottagare ändras inte i efterhand eftersom den redan finns registrerad i Supabase remote history under ett annat versions-ID. Korrigeringen görs som en ny framåtriktad migration.
- Regressionstest har lagts till för att kontrollera både gammal policy borttagen och den nya SELECT-regeln.
- Detta är förberett i en fristående commitkedja. Ingen migration har applicerats i live-databasen och inga tester har körts i CI ännu.
- Read-only dubblettkontroll för `project_photos` gav noll grupper med mer än en rad för samma `project_id`, `company_id` och legacy-namn som börjar med `[BK-LEGACY:`. Indexet är därför inte blockerat av sådana befintliga dubbletter vid kontrolltillfället.
- RLS är aktiverat på `interninfo_posts`, `interninfo_reads`, `interninfo_attachments`, `project_openings`, `project_photos` och `storage.objects`.


## Fortsatt förberedelse – 2026-12-04

- Ny framåtriktad migration: `20261204110000_interninfo_read_receipts_recipient_select.sql`. Den ersätter SELECT-policyn för läskvitton med en uttrycklig kontroll av att användaren får läsa det kopplade Interninfo-inlägget, samtidigt som endast användarens egna kvitton är synliga.
- `src/interninfoRecipientsSecurity.test.mjs` har kompletterats med regressionstest för den nya SELECT-policyn.
- `src/legacySurveyImport.test.mjs` har kompletterats med test av legacy-fotoindexets kolumner och partiella prefixvillkor.
- Förberedda commits efter tidigare kontrollpunkt: `827af269e70be629ec67e336e556a174d1420d9a` (Interninfo SELECT-migration + test + dokumentation) och `18cec3fc156f0c9916182f6d18f14bd633adc951` (test för legacy-fotoindex).
- Ändringarna är fortfarande fristående Git-objekt, inte kopplade till arbetsgrensrefen. Ingen push, CI-körning, Vercel-build eller live-migration har utförts.
- Kvar före release: granska remote migration history och innehållsmappning, komplettera/testa behörighet för project_openings och legacy-indexet, köra full CI och få en aktuell Preview. Därefter manuell acceptanstest med separata företagskonton. Production kräver separat godkännande.


## Projektöppningar – kompletterad ACL- och kodkontroll 2026-12-04

- Read-only ACL-kontroll i live-Supabase visar att `authenticated` har kolumnbaserad UPDATE på markörfälten `marker_number`, `opening_type`, `module_width_mm`, `module_height_mm`, `x_percent`, `y_percent`, `notes` och `updated_at`. UPDATE saknas på identitetsfälten `id`, `company_id`, `project_id`, `photo_id` och `created_by`.
- Det innebär att den planerade RLS-policykorrigeringen inte behöver bredare SQL UPDATE-grants. Appens `saveOpening` uppdaterar endast markörfält; det nya regressionstestet verifierar att identitetsfälten inte skickas i UPDATE-payloaden.
- Regressionstestet kontrollerar även att den avsedda UPDATE-policyn har medlemskrav samt skapare-/projektägare-/adminvillkor i både USING och WITH CHECK.
- Ny förberedd commit: `6f4ff30e3260405a19c3b7f41369710c7c055b3f`. Fristående commitkedja, inte kopplad till aktiv branch-ref. Inga tester körda i CI och ingen live-databas ändrad.

## Fördjupad migrations- och behörighetsgranskning 2026-12-04

### Viktig avvikelse: Interninfo-läskvitton
- Remote migration history innehåller redan `interninfo_recipients` (version `20261203234939`). Därför kommer en ändring i den äldre lokala migrationsfilen inte automatiskt att köras på befintlig databas.
- Live `pg_policies` visar att INSERT, UPDATE och DELETE för `interninfo_reads` fortfarande använder de äldre company-member-reglerna. SELECT-policy begränsar kvitton till egen användare och medlemskap, men den kontrollerar inte mottagarlistan uttryckligen.
- Den forward-only migration som förberetts uppdaterar därför samtliga fyra operationer (SELECT, INSERT, UPDATE, DELETE) med samma mottagarvillkor: författare, alla i företaget när listan är tom, eller uttryckligen vald mottagare.
- Migrationen tar bort både gamla och tidigare nya policynamn innan den skapar rätt versioner. Regressionstestet kontrollerar att alla fyra operationer finns.

### Viktig avvikelse: företagsägarskap
- Live `company_members` har kolumnbaserad UPDATE endast på `role`, vilket är rätt begränsning av SQL-grants.
- Live UPDATE-policy saknar däremot ett uttryckligt villkor som hindrar en owner-rad från att ändras. Den nya förberedda migrationen sätter `role <> 'owner'` i USING och begränsar WITH CHECK till member eller admin (admin endast via owner-kontroll).
- Nytt regressionstest kontrollerar kolumnbegränsning och ägarskydd.

### Migrationer och drift
- Supabase remote history bekräftar att `interninfo_recipients` redan är registrerad. Att samma fil finns lokalt innebär inte att dess senare lokala ändringar har körts live.
- Live saknar fortfarande det avsedda unika legacy-fasadindexet och den avsedda begränsade UPDATE-policyn för project_openings.
- Inga live-ändringar har utförts. All kontroll av databasen har varit read-only.
- Senaste förberedda commit efter dessa ändringar: `0bacc36a5bfa43aee5b36b205b646ae3fa90c57f`; därefter dokumentationscommit kommer att uppdatera denna status.
- CI/testsvit är fortfarande inte körd för den fristående commitkedjan. Vercel Sandbox saknar befintliga sessions; Vercel Preview är fortfarande blockerad av tidigare noterad Hobby build-rate-limit.

### Vercel Preview – CORS-granskning
- Granskning av fyra browser-facing Edge Functions visade att de tidigare accepterade endast två hårdkodade Preview-hostnamn plus stabil testdomän och localhost. En ny commit-specifik Vercel Preview kunde därför nekas av CORS.
- `company-invite-member`, `superuser-admin`, `user-presence` och `interninfo-push` accepterar nu HTTPS-hostnamn för just Vercel-projektet `more-maskiner-app` under teamet `mhnsti-coder`, utöver befintliga explicita origin. Andra Vercel-projekt och icke-HTTPS-hostnamn matchar inte regeln.
- Inbjudningslänkens redirect använder samma verifierade origin-funktion, så inbjudan från Preview går tillbaka till den Preview som användes.
- Nytt test `src/previewOriginSecurity.test.mjs` kontrollerar att samtliga fyra funktioner har samma avgränsade CORS-skydd.
- Dessa Edge Function-ändringar är förberedda i källkod men har inte deployats till Supabase. Det kräver separat godkännande eftersom det ändrar live-funktioner.
- Senaste commit efter denna granskning: `029fb34515e55c905135c17fadfe5db8ae27f815`.

## Slutkontroll – tester, byggen och beroenden 2026-12-04

- Arbetskedjan har körts i en separat Vercel-sandbox från aktiv branch-bas `cd5c899987aaf2d60bbb2a31b1a5acf11af311d1`, med samtliga ändrade källfiler från förberedda commitkedjan applicerade.
- `npm test`: 126 tester godkända, 0 fel.
- `npm run build`: godkänd.
- `npm audit`: först upptäcktes en kritisk jsPDF-sårbarhet i version 3.0.4. Beroendet är uppgraderat till `jspdf ^4.2.1`; efter uppgraderingen visar `npm audit` 0 sårbarheter.
- PDF-biblioteket laddas nu dynamiskt när PDF skapas. Produktionsbygget delar därmed ut jsPDF i en separat chunk och minskar huvudchunkens storlek från cirka 784 kB till cirka 386 kB.
- Bygget visar fortfarande en separat html2canvas-chunk på cirka 199 kB och jsPDF-chunk på cirka 399 kB; dessa laddas vid behov. Inga build-fel.
- Vercel-sandboxen är endast en isolerad testmiljö. Inga ändringar har skickats till aktiv branch eller live Supabase.

### TypeScript-granskning av Edge Functions
- Deno type-check av samtliga fem Supabase Edge Functions hittade två befintliga relations-typfel: `companies(name)` behandlades som ett objekt trots att Supabase-typen är en array.
- `superuser-admin` läser nu första relaterade företagsnamnet via `companies?.[0]?.name`.
- `user-presence` använder den separata företagslookup som redan hämtas och behöver inte läsa företagsrelationen från medlemsraden.
- Efter korrigeringen passerar `deno check --no-lock --node-modules-dir=auto supabase/functions/*/index.ts` för samtliga fem funktioner.
- CI-workflow utökad så att Deno-kontrollen körs automatiskt efter Node-tester och Vite-bygge.

### Slutlig Edge Function-typkontroll
- Deno 2.9.6 har använts för att typkontrollera samtliga fem funktioner under `supabase/functions/*/index.ts`.
- Kontrollen hittade två relationsfel i `superuser-admin` och `user-presence`. De är korrigerade: företagsrelationen hanteras som array där det behövs, och närvarofunktionen använder sin redan hämtade företagslookup.
- Efter korrigeringen: alla fem Edge Functions passerar `deno check --no-lock --node-modules-dir=auto supabase/functions/*/index.ts`.
- Ett extra närvarotest passerar (5/5 i den riktade testfilen).
- GitHub Actions CI kör nu även Deno type-check efter Node-tester och Vite-bygge.
- Senaste förberedda commit: `7870f42c3550dca1d3b7ea009883c68047d13951`.


## Preview-test – Global Superuser Företagsinsyn – 7 december 2026

- Preview för kod-HEAD `1d697cb9c6fc7b9388faa4cedab235a24cdb4541` är inte verifierad.
- Senaste kända blockerande Vercel-svar är Hobby-kvotfelet `api-deployments-free-per-day` (HTTP 402; `retryAfter 86400`). Kontrollera aktuell status innan ny deployment.
- Utgå inte från att en misslyckad deployment automatiskt ligger i kö. Om Vercel inte startar en ny Preview efter kvotens återställning behöver deployment triggas på nytt för arbetsgrenen.
- När Preview finns: testa företagval, startsida, Projektarkiv, Sparade beräkningar, projekt-/beräkningsdetaljer, bilder/öppningsmarkeringar, svenska fältetiketter, audit-loggning och fungerande avslut till Superuser-panelen.
- Testa uttryckligen att insynsläget är skrivskyddat; CI SUCCESS ersätter inte detta manuella test.
- `main` och Production ska inte användas eller ändras i denna verifiering.


## 11. Senaste ändringar – tillägg 2026-12-07

Dessa kontroller ska utföras i en Preview som verifierats mot aktuell arbetsgrens-HEAD. Senaste kända HEAD vid tillägget är `77eb9d4385afd934bd0da419a9572a5266df0739`.

### PDF och inköpslistor
- [ ] Kontrollera att Materialåtgångs PDF innehåller en tydlig inköpslista.
- [ ] Kontrollera inköpslistor i samtliga relevanta beräkningsboxars PDF-exporter.
- [ ] Kontrollera att mängder, enheter och rekommenderade inköpslängder stämmer med respektive beräkningsresultat.
- [ ] Kontrollera trall: vald brädlängd ska styra antal brädor och inköpsraden i PDF:en.

### Trall – val och visuell rekommendation
- [ ] Kontrollera att alternativet med minst spill är förvalt och tydligt markerat.
- [ ] Kontrollera att rekommendationsmarkeringarna använder ByggKalk-rött, inte grönt.
- [ ] Välj en annan brädlängd med radioknappen och kontrollera att valet uppdaterar resultat/inköpslista/PDF.

### Interninfo – mottagare och läskvitton
- [ ] Kontrollera att mottagarvalet för alla visar **Alla medlemmar i företaget**, utan synlig hänvisning till Superuser.
- [ ] Kontrollera att hjälptexten under publicering och publiceringsbekräftelsen inte nämner Global Superuser för det allmänna mottagarvalet.
- [ ] Skicka ett riktat inlägg och kontrollera att avsändaren kan fälla ut mottagarlistan.
- [ ] Kontrollera att listan visar vilka som fått meddelandet och status **Läst** respektive **Inte läst**.
- [ ] Kontrollera att läskvitto uppdateras efter att mottagaren öppnat/läst inlägget.
- [ ] Kontrollera att mottagaren ser korrekt olästräknare och att den minskar/försvinner när inlägget lästs.
- [ ] Kontrollera både riktade inlägg och inlägg till alla medlemmar med separata testkonton.

### Slutkontroll och testpilotperiod
- [ ] Bekräfta att Preview motsvarar aktuell arbetsgrens-HEAD innan testning.
- [ ] Gör gemensam slutavstämning med användaren.
- [ ] Om allt godkänns: frys versionen under testpiloternas testperiod (cirka en vecka). Gör inga önskemålsuppdateringar under perioden; åtgärda endast allvarliga fel.
- [ ] Samla testpiloternas återkoppling innan nästa utvecklingsomgång.


## Tillägg till slutkontroll – PDF-knapp
- Kontrollera att Skapa PDF ligger direkt under Spara i alla gemensamma kalkylboxar.
- Kontrollera att knappen är röd, fullbredd och inte längre finns i resultatets övre del eller sidhuvudet.
- Kontrollera även Staket och Fasad & panel.
- Testa PDF-exporten i varje relevant box samt mobil layout.

- Fönster & dörrar: kontrollera att endast en PDF-knapp visas, längst ned i vyn, med röd primärstil. Autosparningen ska fungera oförändrat.
