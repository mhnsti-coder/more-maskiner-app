## 2026-12-30 – Projektsummering av körsträcka för hela företaget
- Projektens körsträcka hämtas via `get_project_diary_kilometers`, som summerar körningar per projekt och datum över företagets registreringar, inte bara den inloggade användarens egna rader.
- RPC-funktionen kräver inloggad användare, aktivt medlemskap i företaget och verifierar att valt projekt tillhör företaget. Endast summerade km per datum/projekt returneras.
- Migration applicerad och versionshanterad: `20261230133000_add_project_diary_kilometers_summary_rpc.sql`.
- Ingen ändring av befintlig tidsåtkomst eller RLS på `project_diary_entries`.

## 2026-12-30 – Körsträcka i Dagboken och Våra Projekt
- Dagbokens befintliga tidsregistrering har utökats med ett frivilligt fält **Körsträcka (km)**. Körsträckan sparas på samma tidsregistrering som arbetstid och följer med vid redigering och borttagning. Flera registreringar samma dag kan användas för flera körningar.
- Databasen har fått kolumnen `project_diary_entries.kilometers` (numeric, standardvärde 0, kontroll att värdet inte är negativt) och ett partiellt index för projektens körsträcka. Befintliga tidsregistreringar bevaras och får 0 km.
- Dagbokens PDF redovisar körningar per projekt med datum och km samt separat projektgruppering; ingen totalsumma för samtliga projekt.
- Våra Projekt visar sammanlagd körsträcka per projekt både i projektlistan och när projektet öppnas.
- ”Visa arbetstid PDF” kompletteras med körningar per datum och projektsumma.
- Ändrat: `src/ProjectDiary.jsx`, `src/ProjectsWorkspace.jsx`, `src/projects.css`; migration `20261230130000_add_project_diary_kilometers.sql`.
- Databasmigrationen är applicerad i Supabase-projektet `gjjtavsxpznxcuzfoqfq`. Kod och Preview/CI ska verifieras innan funktionen anses klar. Användartest återstår.
- Endast aktiv gren `byggkalk-boxar-och-fristaende-fonster-dorrar`. Ingen ändring av `main`, Production eller ByggKalk.se.

## 2026-12-30 – Inbjudningslänk och testguide använder app.byggkalk.se

- Den publika appadressen är nu `https://app.byggkalk.se`.
- Supabase Edge Function `company-invite-member` är uppdaterad och aktiv i version 11. Nya inbjudningsmejl får `https://app.byggkalk.se` som redirect efter aktivering; den nya domänen är också tillåten som CORS-origin. `verify_jwt=true` är oförändrat.
- Källfilen är uppdaterad på den aktiva grenen `byggkalk-boxar-och-fristaende-fonster-dorrar` (commit `7678e3e6ba17b3942c8ce7a11e229a4342f96370`).
- Testarguiden har uppdaterats med klickbar länk och synlig adress `https://app.byggkalk.se`; ny PDF finns i Library som `ByggKalkguide_slutlig_appadress.pdf`.
- Ingen ändring av `main` eller Vercel Production har gjorts.

---

## 2026-12-29 – Projektanteckningar: användartest godkänt

- Användaren har testat Projektanteckningar i Vercel Preview och bekräftat att anteckningar kan sparas och tas bort samt att de kommer med i **Visa arbetstid PDF**.
- Beslutad och godkänd princip: sparade anteckningar är oföränderliga i gränssnittet. De kan inte redigeras i efterhand. Behöver innehållet rättas skrivs en ny anteckning; anteckningar kan tas bort av behörig användare.
- Funktionen är därmed praktiskt verifierad av användaren i Preview. Den ska inte beskrivas som väntande användartest.
- Vercel Preview uppgavs vara grön/READY av användaren. Användartestet bekräftar anteckningsflödet och att PDF-exporten innehåller anteckningarna.
- Ingen ytterligare kodändring behövs för att lägga till redigering; den ska inte införas. Behåll nuvarande beteende.
- Endast aktiv gren `byggkalk-boxar-och-fristaende-fonster-dorrar`. Ingen ändring av `main`, Production eller ByggKalk.se.

---

## 2026-12-29 – Separata projektanteckningar (implementerade i Preview-grenen)

- Ny tabell `public.project_notes` lagrar anteckningar separat från `projects.notes` och projektets dagbok. Befintliga projektfält och dagboksdata återanvänds eller skrivs inte över.
- Projektvyn visar en egen sektion **Projektanteckningar** med datum, författare och text. Inloggade företagsmedlemmar kan läsa och lägga till anteckningar; författaren och företagets administratör kan ta bort anteckningar.
- **Visa arbetstid PDF** innehåller en separat sektion med projektanteckningarna i tidsordning. Detta är bekräftat i användartest. Befintliga arbetstidssammanställningar lämnas oförändrade.
- RLS begränsar åtkomst till aktiva företagsmedlemmar och säkerställer att projektet hör till samma företag. Författar-ID måste motsvara inloggad användare vid skapande.
- Ändrade filer: `src/ProjectsWorkspace.jsx`, `src/projects.css`, `supabase/migrations/20261229180000_create_project_notes.sql`.
- Kodcommits: `eca29915334d5b006b2684bdf4eaad06ec8e8713` (projektvy), `d5ef17b5b1289852b17eaba180f9bca7b01caecf` (CSS), `d98ba579947d436a0e85fb9c7c4b4669c2e2f6af` (migrationsfil).
- SQL-migreringen har körts i Supabase-projektet `gjjtavsxpznxcuzfoqfq`. Vercel Preview var grön/READY och användaren har testat anteckningsflödet samt PDF-innehållet. Anteckningar kan inte redigeras, men kan tas bort av behörig användare.
- Endast aktiv gren `byggkalk-boxar-och-fristaende-fonster-dorrar`. Ingen ändring av main, Production eller ByggKalk.se.

---

## 2026-12-29 – Personlig åtkomstlänk till befintligt konto (implementerad och användartestad)

- Superuser-panelen har en separat åtgärd **Skicka personlig länk** för ett redan registrerat ByggKalk-konto.
- Funktionen skickar en Supabase Magic Link via `signInWithOtp` till användarens redan registrerade e-postadress, med `shouldCreateUser: false`. Den skapar alltså inte ett nytt konto och använder inte lösenordsåterställning.
- Länken går till den befintliga ByggKalk Preview-adressen och låter användaren passera Vercels skyddade Preview-inloggning. Syftet är att användaren på en ny mobil ska kunna öppna ByggKalk och lägga till appen på hemskärmen.
- Användaren har bekräftat praktiskt: mejlet kom med texten ”Sign in”, länken tog användaren förbi Vercels inloggningssida och in i ByggKalk, och det gamla lösenordet fungerar fortfarande. Flödet är därmed bekräftat i Preview.
- Superuser-auktorisering och revisionsloggning är kvar. Inbjudningsflödet och `company-member-password-reset` är inte ändrade. Inga användarkonton, lösenord, roller, medlemskap, projekt eller projektdata ändras av åtkomstlänken.
- Frontendknappen finns i `src/SuperuserPanel.jsx`. Edge Function `supabase/functions/superuser-member-access-link/index.ts` skickar Magic Link (tidigare version använde felaktigt password recovery; detta är korrigerat).
- UI-commit: `334c0d84a4ba29d4ce8bd8797281b92ca33efade`. Edge Function Magic Link-commit: `636d3797f96d6c094818d2a5f7c1b72fe8742f34`.
- Supabase Edge Function `superuser-member-access-link`: ACTIVE, version 2, `verify_jwt=true`.
- Vercel Preview: READY, commit `636d3797f96d6c094818d2a5f7c1b72fe8742f34`, deployment `dpl_4i2PowWe2L5cTDfKSitcUm3qS9yE`, branch-URL https://more-maskiner-app-git-byggkalk-boxar-och-fr-dfebce-mhnsti-coder.vercel.app.
- Ingen Production-deploy, ingen ändring av main eller ByggKalk.se. Endast aktiv utvecklingsgren.

## 2026-12-16 – Superuser ska inte visas som företags- eller projektmedlem
- Användarens uttryckliga krav: appen ska fungera precis som idag, med enda skillnaden att det globalt provisionerade superuser-kontot inte visas som vanlig medlem i företagens medlems-/kollegelistor eller som valbar/tilldelad projektmedlem.
- Superuser ska fortsatt kunna se och granska företagens projekt och uppgifter via befintliga superuser-funktioner. Befintliga medlemskopplingar och projektmedlemskap ska ligga kvar oförändrade.
- Implementerat som ren visnings-/urvalsfiltrering i frontend med hjälparen `src/superuserDisplay.js`, som identifierar det redan provisionerade superuser-ID:t från migrationsgrunden. Ingen auth-, RLS-, roll-, behörighets- eller affärslogik har ändrats.
- Filtreringen gäller företagsmedlemslistan, kollegor, sparade beräkningars personfilter, projektens tilldelade personer och personväljare samt Projektöverblickens ansvariga.
- Inga SQL-frågor som skriver data, inga medlems-/projektkopplingar, inga tabeller, inga migreringar och inga Edge Functions har ändrats eller deployats. Befintliga projekt, beräkningar, dagböcker och dokument är orörda.
- Ändrade filer: `src/superuserDisplay.js`, `src/CompanyMembersPanel.jsx`, `src/CompanyColleaguesPanel.jsx`, `src/main.jsx`, `src/ProjectsWorkspace.jsx`, `src/ProjectOverviewWorkspace.jsx`.
- Kodcommits: `dfa3cfea95d1472f724d3b06a62ac624852e0130`, `6f3e6e007793a66988f88e221fbcf54a312e0843`, `dd6e959d3ce304a895c8df59587588235b8ecaa1`, `404e5c706d47d90d2bd204496b6808f6c6ffa998`, `ea1c11597f93422b5da8c7512597cf96f6a89701`, `2093db70d5bca690d57fd8c8444d8a9da9c26091`.
- Vercel Preview för senaste kodcommit är READY: deployment `dpl_37TeV9rfuse45ECWB3NjkAMRkEgw`, https://more-maskiner-o0mo6rbuz-mhnsti-coder.vercel.app. CI-tester är inte verifierade för denna ändring.
- Nästa steg: användaren testar Preview med superuser-kontot. Kontrollera medlemslistor, Kollegor, projektets tilldelade personer, personväljaren och Projektöverblicken. Kontrollera även att Superuser-panelens befintliga insyn och företagsdata fungerar som tidigare.
- Endast aktiv gren `byggkalk-boxar-och-fristaende-fonster-dorrar`. Ingen merge till main, ingen Production-deploy och ingen ändring av ByggKalk.se.

---

## 2026-12-16 – Tidsuppskattning: referenstidsfältet låst
- Användaren bad att fältet **Referenstid per m (timmar)**, exempelvis `0.06`, inte längre ska kunna ändras.
- Befintlig specifikation `TIDSUPPSKATTNING-SPEC.md` anger redan att referenstiden är låst och inte får redigeras av snickaren. Den nuvarande komponenten avvek från detta genom att visa ett redigerbart inputfält.
- Fältet är nu `readOnly` och har `aria-readonly="true"`. Det visas fortfarande med källvärdet; användaren kan markera/kopiera värdet men inte skriva över det. Hjälptexten anger att referenstiden hämtas från källunderlaget och inte kan ändras.
- Fältet **Egen uppskattad tid** är fortsatt redigerbart. Mängd, beräkningsregler, totalsummor, sparande, PDF och projekt-/dagboksflöden är inte avsiktligt ändrade. Befintliga sparade värden/override-värden skrivs inte om av denna ändring.
- Ändrade filer: `src/TimeEstimateCalculator.jsx` och riktat regressionstest i `src/timeEstimateApp.test.mjs`.
- Kodcommit med test: `8abb25529db850ce4b0589a1898ae5f89f566365` på aktiv gren `byggkalk-boxar-och-fristaende-fonster-dorrar`.
- Det nya riktade testet passerade (test 261). CI-run `49775239152` misslyckades på två andra befintliga tester: Calculation PDFs (test 55) och Project workspace facade placeholders/PDF output (test 229). `npm run build` och Deno-kontrollen hoppades över eftersom teststeget misslyckades. Vercel Preview är READY för kodcommitten: deployment `dpl_AW1uJT1a8CGQRgQGaMpz7FSuEmg9`, https://more-maskiner-l4cqm69d7-mhnsti-coder.vercel.app.
- Nästa steg: användaren ska verifiera i Preview att referenstidsfältet inte går att skriva i och att Egen uppskattad tid fortfarande går att fylla i. Ändra inget mer innan återkoppling.
- Endast aktiv utvecklingsgren. `main`, Production och ByggKalk.se är orörda.

---

## 2026-12-16 – Återställ övre menyrad på startsidan
- Användaren upptäckte att den övre menyraden/menyåtgärderna saknades på den nya startsidan. Orsaken var den startsidespecifika CSS-regeln `main.main:has(.home-screen) > .topbar { display:none; }` i `src/legacy.css`.
- Den enda ändringen är att ta bort denna regel, så den befintliga `.topbar`-layouten och dess menyåtgärder åter visas även på startsidan. Ingen menyfunktion, navigering, knapphantering, data eller annan box har ändrats.
- Ändrat endast: `src/legacy.css`. Kodcommit `13737d1f520c677bda407156bcf02695314d6535` (`Restore top navigation on homepage`) på aktiv gren.
- Vercel Preview startad för denna commit: deployment `dpl_8MekFgQcCoKB3T1QbDrsjEbq9eNK`, URL https://more-maskiner-rhoqvh9tk-mhnsti-coder.vercel.app. Status vid dokumentation: BUILDING; invänta READY och be användaren verifiera att toppmenyerna är tillbaka.
- Startsidan i övrigt är fortsatt godkänd och ska behållas. Inga andra visuella eller funktionella ändringar utan uttrycklig beställning. `main`, Production och ByggKalk.se är orörda.

---

## 2026-12-16 – Startsida godkänd efter mobiltest och renderfelsrättning
- Den nya visuella startsidan är nu manuellt testad av användaren på mobil och godkänd. Startsidan visas korrekt utan renderfel och samtliga boxar går att öppna.
- Renderfelet var `Can't find variable: ChartNoAxesColumnIncreasing`. Orsaken var att startsidan refererade till ett ikonnamn som inte var importerat. Endast ikonreferensen i `src/HomeScreen.jsx` ändrades till den redan importerade `BarChart3`; inga funktioner, callbacks, navigeringar, beräkningar, sparflöden eller data ändrades i rättningen.
- Användaren har även visat Dagboken efter test. Dagbokens vy bedöms fungera och se bra ut. Användaren vill behålla övriga boxar som de är; inga fler visuella ändringar ska göras där.
- Startsidan är godkänd i nuvarande utseende: hero-bild, Skapa Projekt, tre projekt-/administrationskort, Tidsuppskattning och Sparade beräkningar samt åtta beräkningsverktyg i två kolumner. Behåll utseendet. Ändra inte andra boxar utan uttrycklig ny beställning.
- Senaste commit: `788a4b09e924d31817d17b98dbab0197db700d34` (`Fix missing project overview icon`), på aktiv gren `byggkalk-boxar-och-fristaende-fonster-dorrar`.
- Senaste Vercel Preview: READY, deployment `dpl_6ZpTh7R51KGDLbPJM32sED4sZTMs`, URL https://more-maskiner-b3whb9l8j-mhnsti-coder.vercel.app. Användaren har därefter manuellt bekräftat att startsidan fungerar och att boxarna går att öppna.
- CI-resultat för exakt commit `788a4b09` är inte verifierat här. Föregående CI-run `49766123402` gällde föregående startsidescommit och rapporterade 291 godkända tester samt 2 fel i tester för Calculation PDFs och Project workspace. Påstå inte att CI är grönt för senaste commit.
- Fortsatta ramar: endast visuella ändringar om användaren uttryckligen beställer dem; inga funktionella ändringar eller nya funktioner på eget initiativ. Arbeta endast på aktiv utvecklingsgren. `main`, Production och ByggKalk.se är orörda och får inte ändras utan uttryckligt godkännande.
- Nästa steg: invänta användarens fortsatta teståterkoppling/prioritering. Inga fler ändringar är beställda.
 
---

## 2026-12-16 – Ny sidlayout för Fönster & dörrar-PDF
- Fasadbilderna visas nu i ett 2×2-rutnät med upp till fyra bilder per A4-sida. F/D-markeringarna följer med och skalas proportionellt med bilderna.
- Beställningssammanställningen börjar på en egen sida. Tabellen hålls på en sida genom att radhöjd och textstorlek anpassas efter antalet öppningar.
- Projektunderlagets rubrik och projektinformation ligger på en inledande sida. Företagslogotyp/header och ByggKalk-footer läggs på samtliga PDF-sidor.
- Ändrat: `src/ProjectsWorkspace.jsx`. Commit `390a734de88318803d9fb76a033f071cb2bc56b9` på aktiv gren. Ändringen är inte ännu verifierad i en ny Preview; Vercels dygnskvot blockerar nya deployment-anrop. Ingen ändring av main, Production eller ByggKalk.se.

## 2026-12-16 – Enhetlig presentation i Fönster & dörrar-PDF
- Användartest visade att öppningsuppgifterna visades som löpande text under varje fasadbild samtidigt som samma uppgifter fanns i den nedre beställningstabellen.
- Den separata löptexten under bilderna är borttagen. Fasadbilderna behåller sina F/D-markeringar och öppningsmått/typ/anteckningar presenteras samlat i beställningstabellen med kolumnerna Nr, Fasad, Typ, Bredd, Höjd och Anteckning.
- Syftet är en enda konsekvent och professionell presentation utan dubblerade uppgifter.
- Ändrat: `src/ProjectsWorkspace.jsx`. Commit `15fa08c7124e1330446e8575c0c891d11c9af92f` på aktiv gren. Ny Preview krävs för användartest. Ingen ändring av main, Production eller ByggKalk.se.

## 2026-12-16 – Rättning: PDF för Fönster & dörrar
- Användartest av Preview visade felmeddelandet `Can't find variable: displayNumber` när PDF-underlaget skapades.
- Orsak: formateringsfunktionen `displayNumber` låg lokalt i en annan PDF-funktion och var därför inte tillgänglig i `createFacadePdf`.
- Funktionen är nu definierad i rätt omfattning i `createFacadePdf`. Modulmått och separata rubriker **Bredd** och **Höjd** behålls.
- Ändrat: `src/ProjectsWorkspace.jsx`. Commit `c443697ac9fbccf1f71400412f326e07f5a9f05e` på aktiv gren. CI och ny Preview ska verifieras. Ingen ändring av main, Production eller ByggKalk.se.

## 2026-12-16 – Fönster & dörrar: modulmått i PDF
- Projektets fasad-PDF visar nu öppningarnas mått som modulmått i stället för millimeter. Bredd och höjd redovisas separat med rubrikerna **Bredd** och **Höjd**.
- Exempel: lagrade värden 1000 × 1200 mm visas som Bredd 10 och Höjd 12. Omräkningen görs endast vid PDF-presentation; databasens millimeterlagring, redigeringsfält, markeringar och övriga beräkningar är oförändrade.
- Ändrat: `src/ProjectsWorkspace.jsx`. Commit `0f29a3d68db7cce977ac89c617cd8f6fc344c756` på aktiv gren `byggkalk-boxar-och-fristaende-fonster-dorrar`.
- CI och Vercel Preview ska verifieras före användartest. Ingen ändring av `main`, Production eller ByggKalk.se.

[object Object]

## 2026-12-15 – Redigera namn på användarkonto i Superuser
- Superuser-panelen får en separat **Ändra namn**-åtgärd bredvid kontots visningsnamn. Namnet valideras som obligatoriskt och högst 120 tecken.
- Ändringen sparas i Supabase Auth `user_metadata.full_name` och synkroniseras till samtliga befintliga `company_members.full_name`-rader för användaren, så namnet blir konsekvent i Superuser och företagets medlemsvyer.
- E-post, telefonnummer, företagskopplingar, roller, projektmedlemskap och övriga kontouppgifter påverkas inte.
- Ändrade filer: `src/SuperuserPanel.jsx` och `supabase/functions/superuser-admin/index.ts`. Kräver CI samt deploy av Edge Function och Preview innan praktiskt test. Endast aktiv utvecklingsgren; ingen Production-deploy eller merge till main.


## 2026-12-15 – Senaste verifiering: Preview godkänd
- Senaste commit: `b01c232710494849808e03003d2ccf6f1bf5b8dc` (`Align document action test with accessible file controls`).
- CI-run `49558179130` är SUCCESS: npm install, npm test, npm run build och Deno-kontroller passerade.
- Supabase Edge Function `superuser-admin` är deployad, version 25.
- Vercel Preview är READY: https://more-maskiner-blfuo2lan-mhnsti-coder.vercel.app (deployment `dpl_24vegaeUE8JbUTqfWqGYSMoTjtk4`). Branch: `byggkalk-boxar-och-fristaende-fonster-dorrar`. Ingen Production-deploy.
- Användaren har testat Preview och bekräftat att allt fungerar. Följande är därmed godkänt: ändra kontonamn i Superuser, synkronisering av namnet till företagets medlemslistor samt dokumenthantering (bildminiatyrer/förhandsvisning, öppna filer, byt namn, ladda ned och radera). Tidigare godkända projektflöden och Projektöverblick kvarstår som fungerande.
- Den tidigare anteckningen om att CI, Edge Function och Preview återstod är inaktuell; dessa steg är nu klara.
- Nästa steg: invänta användarens prioritering. Möjlig framtida funktion, ännu inte påbörjad eller beställd: tidsuppföljning per projekt i Våra Projekt, genom att jämföra befintlig Tidsuppskattning med registrerad tid i Dagbok. Ändra inte Tidsuppskattning eller Dagbok i detta arbete utan uttrycklig beställning.
- Projektregler gäller fortsatt: arbeta endast på aktiv gren; ändra inte main/Production eller ByggKalk.se utan uttryckligt godkännande. Bevara befintliga projekt, medlemskap och fungerande beteenden.


## 2026-12-15 – Tidsuppföljning i projekt: timmar och minuter
- Projektvyn jämför befintlig referenstid och egen uppskattad tid från projektets sparade Tidsuppskattningar med faktisk registrerad tid från Dagboken.
- Jämförelsen visas i timmar och minuter i stället för decimaltimmar. Exempel: 4,04 timmar visas som 4 tim 2 min.
- Differenser behåller plus/minus så det framgår om registrerad tid ligger över eller under uppskattningen.
- Formatteringen och jämförelselogiken har tester i `src/projectTimeComparison.test.mjs`.
- Senaste ändring: `4d443d46fa249a7dc29266c94a033c4fe0e7e09c` på aktiv gren `byggkalk-boxar-och-fristaende-fonster-dorrar`.
- CI och Preview är ännu inte verifierade för denna ändring. Ingen Production-deploy eller ändring av main.


## 2026-12-15 – Färg på tidsdifferens
- Raden ”Skillnad mot egen uppskattning” är grön när faktisk registrerad tid är lägre än egen uppskattning (arbetet blev klart snabbare).
- Raden är röd när faktisk tid är lika med eller högre än uppskattningen.
- Ändring i `src/ProjectsWorkspace.jsx` och `src/projects.css`; ingen ändring av beräknings- eller registreringslogik.
- Senaste CSS-commit: `ecfb92fe860514c058ffb55669727011bdfe017d` på `byggkalk-boxar-och-fristaende-fonster-dorrar`. Preview/CI återstår att verifiera.


## 2026-12-15 – Tidsuppskattning: en sammanlagd vald tid
- Krav: båda tiderna ska finnas kvar och visas per arbetsmoment: Referenstid och Egen uppskattad tid.
- Beräkningsregel: om egen uppskattad tid är angiven används den för momentet; annars används referenstiden. Bara en av tiderna räknas per moment.
- Kalkylvyn, sparad tidsuppskattning, projektets tidsuppföljning och PDF ska visa en enda sammanlagd tidsuppskattning i timmar och minuter.
- Dagbokens faktiska arbetstid jämförs mot den sammanlagda tidsuppskattningen. Differensens färg: grön om faktisk tid är kortare; röd om faktisk tid är lika lång eller längre.
- Ändringen återanvänder befintliga sparade värden och Dagboksdata. Inga nya tabeller/migreringar och ingen ändring av registreringsflödet.
- Ändrade filer: `timeEstimateEngine.js`, `TimeEstimateCalculator.jsx`, `companyInsightTimeEstimate.js`, `TimeEstimateReadonlyDetails.jsx`, `projectTimeComparison.js`, `ProjectsWorkspace.jsx`, `pdfExport.js`, `time-estimate.css` samt tester.
- Endast aktiv utvecklingsgren. CI och Preview återstår; Production/main/ByggKalk.se är orörda.


## 2026-12-15 – Preview stoppad av Vercel-kvot
- För den nya ändringen försöktes Preview skapas för commit `447688ffbd0667f389c7780f3cc79ecbf76f43a5`.
- Vercel accepterade inte deployment-anropet: HTTP 402 `payment_required`, resurs `api-deployments-free-per-day`, gränsen för fler än 100 deployment-anrop per dygn. Vercel svarade med `retryAfter: 86400`.
- Ingen deployment startade för denna ändring. Ingen Production-deploy.
- CI-resultat har ännu inte kunnat hämtas för committen. Kodändringen behöver verifieras och få en Preview när kvoten tillåter.


### Egen uppskattad tid – inmatning
- Egen uppskattad tid kan anges som timmar:minuter, exempelvis `0:30`, `1:00`, `1:15`.
- Hjälptext visas direkt under fältet med exempel.
- Äldre sparade decimaltimmar fortsätter att fungera.
- Omvandlingen sker endast vid beräkning; sparade värden och projekt-/dagboksflöden ändras inte.
- Ny ändring behöver verifieras i Vercel Preview.

## Återgång till projekt efter redigering – 15 december 2026
- När en befintlig beräkning öppnas för redigering från ett projektarkiv markeras ursprungsprojektet.
- Efter lyckad sparning återgår appen till samma projektvy i Projektarkivet.
- Gäller vanliga beräkningar, Staket & panel, Tidsuppskattning samt Fönster & dörrar.
- Om sparningen misslyckas stannar användaren kvar i redigeringsvyn och får befintligt felmeddelande.
- Nya beräkningar och redigeringar som öppnas från Sparade beräkningar får inte detta återgångsbeteende.
- Vid redigering av en projektkopplad vanlig beräkning bevaras projektkopplingen vid sparning.
- Ändringen är gjord på den aktiva grenen `byggkalk-boxar-och-fristaende-fonster-dorrar`. Preview-verifiering återstår. Ingen ändring av main eller produktion.


## 2026-12-15 – Tydligare markeringar i Fönster & dörrar
- Endast presentationen i `OpeningsSurvey.jsx` och `openings-survey.css` är ändrad.
- Instruktionen under fasadbilden har större text, bättre kontrast, tydligare bakgrund och ikon.
- Varje fönster-/dörrmarkering visas som en tydlig redigeringsknapp med beteckning, aktuella modulmått och texten **Ändra modulmått** samt pennikon.
- Knappen använder samma befintliga klickhantering (`setSelected`) som tidigare. Modal, måttfält, sparning, placering, beräkningar och datamodell är orörda.
- Gäller alla fasader eftersom samma komponent används för varje fasad.
- Endast aktiv gren `byggkalk-boxar-och-fristaende-fonster-dorrar`. Preview och test återstår. Ingen ändring av main, Production eller ByggKalk.se.


## 2026-12-15 – Rättningar för redigering och projektberäkningar
- Projektets beräkningsfråga hämtar nu även `project_id`. Det behövs för att öppna en befintlig beräkning med korrekt projektkoppling och uppdatera samma databaspost vid redigering.
- Autosynk i Fönster & dörrar pausas medan en markering är öppen i redigeringsrutan. När rutan stängs/ändringen bekräftas sparas det färdiga värdet, så mellanliggande tangenttryckningar (exempelvis första siffran i 14) inte sparas separat.
- Projektets resultat för Fönster & dörrar visar modulmått i dm, både i fasadens öppningslista och i beräkningens detaljvy. Databasens lagring i mm är oförändrad.
- Varje projektberäkning har nu åtgärden **Ta bort beräkning** med bekräftelse. Endast den valda raden i `build_saved_calculations` tas bort, avgränsat med beräknings-ID, företag och aktuellt projekt. Projekt, foton, öppningsmarkeringar och Dagbok påverkas inte.
- Ändrade filer: `src/ProjectsWorkspace.jsx`, `src/OpeningsSurvey.jsx`, `src/projects.css`. Den tidigare ändringen i samma arbetsflöde lade till `project_id` i projektets beräkningshämtning.
- Senaste ändringarna ligger endast på `byggkalk-boxar-och-fristaende-fonster-dorrar`. CI och Preview måste verifieras innan användartest. Ingen ändring av main, Production eller ByggKalk.se.


## 2026-12-15 – Tydligare åtgärder i projektets Fönster & dörrar
- Pennikonen vid varje öppning ersätts med en synlig knapp med texten **Ändra modulmått**. Den använder samma befintliga redigeringsfunktion och ändrar inte sparlogik eller data.
- Knappen som öppnar hela Fönster & dörrar-redigeringen heter nu **Lägg till eller redigera fasadbilder**. Den öppnar samma befintliga redigeringsläge för fasadbilder och markeringar.
- Ta bort-ikonen och dess befintliga bekräftelse/flöde är oförändrade. Separata **Lägg till bilder** och PDF-funktioner är oförändrade.
- Ändrade filer: `src/ProjectsWorkspace.jsx` och `src/projects.css`. Endast aktiv gren `byggkalk-boxar-och-fristaende-fonster-dorrar`; CI och Preview återstår. Vercels tidigare kvotbegränsning kan fortfarande stoppa Preview. Ingen ändring av main, Production eller ByggKalk.se.


## 2026-12-15 – Tydligare åtgärder och projektens faktiska slutdatum
- Fönster & dörrar: redigeringsrutan för en enskild markering får rubriken **Redigera markering #F1/D1** och en tydligare visuell hierarki. Stängknappen får en tydlig röd knappform.
- Projektets öppningsrader: **Ändra modulmått** och ta bort-markeringen får tydliga röda åtgärdsknappar. Dokumentradens ikonåtgärder får samma tydliga knappform. Funktionen bakom knapparna är oförändrad.
- Projektöverblicken hämtar avslutsdatum från den befintliga `project_status_history`-postens `created_at` för projekt med aktuell status Avslutat. Det datumet används som tidslinjens slut och visas som projektets slutdatum. Återöppnade projekt använder åter sin planerade sluttid.
- Ingen ny databasstruktur eller migrering. Befintlig statusändring och återöppning är oförändrade; avslutsdatumet hämtas ur redan befintlig statuslogg.
- Ändrade filer hittills: `src/OpeningsSurvey.jsx`, `src/openings-survey.css`, `src/projects.css`, `src/ProjectOverviewWorkspace.jsx`.
- Ändringarna är endast gjorda på aktiv gren `byggkalk-boxar-och-fristaende-fonster-dorrar`. CI och Preview återstår. Vercel-kvot kan stoppa Preview. Ingen ändring av main, Production eller ByggKalk.se.


## 2026-12-15 – Fortsatt knappstandardisering
- Tidsuppskattning: primära och sekundära åtgärdsknappar har nu samma tydliga röda knappstil. Ta bort arbetsmoment har fått en tydlig röd ikonknapp. Filterval och kryssrutor är fortsatt valkontroller och inte röda åtgärdsknappar.
- Dagbok: Redigera, PDF, periodnavigering och Idag har tydliga röda knappytor. Dag/Vecka/Månad-väljaren och expanderbara dagsrader behåller sin neutrala/markerade väljardesign.
- Företag/Interninfo: destruktiva medlems- och informationsåtgärder har tydligare röd knappform. Medlemsrader och informationsinlägg behåller sin kort-/radform.
- Filer ändrade i denna etapp: `src/time-estimate.css`, `src/style.css`.
- Fortsatt arbete görs stegvis på den aktiva grenen. Ingen ändring av funktionernas affärslogik, sparade data, `main`, Production eller ByggKalk.se.
- Preview/visuell testning återstår tills Vercel-kvoten tillåter ny deployment.


## 2026-12-15 – Projektöverblick: behåll hämtat avslutsdatum
- Rättat en dubbel state-uppdatering i `ProjectOverviewWorkspace.jsx` som omedelbart skrev över projektlistan med rådata efter att avslutsdatum från den befintliga statusloggen hade lagts till.
- Projekt med status Avslutat behåller nu `closed_at` från statusloggen i den visade projektlistan; projektöverblickens filtrering och tidslinje kan därmed använda det faktiska avslutsdatumet.
- Statusloggen används redan av projektarkivets befintliga `listProjectStatusHistory`-funktion. Ingen ny tabell, migrering eller ändring av sparade projektdata.
- Ändringen är gjord på aktiv gren `byggkalk-boxar-och-fristaende-fonster-dorrar`. Preview och visuell verifiering återstår; Vercels tidigare build-kvot kan fortfarande blockera deployment. Ingen ändring av `main`, Production eller ByggKalk.se.


## 2026-12-15 – Projektöverblickens knappstandard
- Föregående, Nästa och Idag är nu tydliga röda åtgärdsknappar med minst 44 px höjd, hover- och fokusmarkering samt inaktiverat läge.
- Växlingen mellan 14 dagar och Månadsöverblick behåller neutral/markerad väljardesign. Projektkort och tidslinjens statusfärgade projektfält är fortsatt neutrala/statusstyrda, inte röda.
- Endast presentationen är ändrad; navigering, vyval och projektöppning använder samma befintliga funktioner.
- Ändrat: `src/projects.css` på aktiv gren. Preview/visuell testning återstår. Ingen ändring av `main`, Production eller ByggKalk.se.


## 2026-12-15 – Knappstandard i Interninfo och administration
- Interninfo: PDF-export och övriga sekundära åtgärder i sidhuvudet har tydlig röd knappform. Publicera/Skicka-knappar är fortsatt röda. Mottagarval, bilagor, markera-läst och informationskort behåller sina egna neutrala/interaktiva uttryck.
- Adminmeny: Hantera medlemmar visas som en tydlig röd åtgärdsknapp. Versionshistorikens uppdateringsikon är fortsatt en separat ikonåtgärd.
- Superuser-panel: sekundära åtgärdsknappar har röd standard. Filterval, expanderbara användarrader och företags-/informationskort behåller sina separata neutrala val- och kortstilar. Destruktiva åtgärder behåller sin befintliga röda/danger-stil.
- Stängknappar i berörda modalhuvuden får minst 40×40 px klickyta.
- Endast CSS ändrad i denna etapp (`src/style.css`). Ingen ändring av funktioner, data eller behörigheter. Endast aktiv utvecklingsgren; Preview/visuell testning återstår.


## 2026-12-15 – Medlemsadministration och slutkontroll av knappgrupper
- Medlemsadministration: åtgärder för att spara/ändra medlemsuppgifter får tydlig röd knappstil och minst 40 px höjd. Medlemsrader, roll-/statusinformation och neutrala informationsblock behåller sitt befintliga uttryck.
- Stäng- och uppdateringsikoner i medlems- och adminpaneler får minst 40×40 px klickyta.
- Genomgången omfattar även Dagbok, Tidsuppskattning, Projektöverblick, Interninfo, Superuser, Adminmeny, Hjälp, Profil och Skapa projekt. Väljare/segment, statusfärger, expanderbara rader, projektkort, bilagor och informationsblock har lämnats med sina avsedda visuella uttryck.
- Ändrat i denna etapp: `src/style.css`. Ingen affärslogik, databasstruktur, sparad data eller behörighet har ändrats.
- Arbetet är fortsatt endast på `byggkalk-boxar-och-fristaende-fonster-dorrar`. Vercel Preview är fortfarande begränsad av build-kvoten; visuell kontroll i Preview återstår.


## 2026-12-15 – Fönster & dörrar: projektets öppningsredigering
- Projektvyns separata inline-formulär för öppningsmått har ersatts med en tydlig modal/dialog, så redigeraren inte längre hamnar långt ned i fasadlistan.
- Dialogen visar fasadens namn och markeringens nummer i rubriken, så det framgår vilken öppning som redigeras.
- Modulbredd och modulhöjd visas i dm, i linje med övriga Fönster & dörrar-vyn. Vid sparning omvandlas dm till mm för befintlig databaslagring; datamodell och sparade värden ändras inte.
- Nya markeringar använder samma dialog och dm-enheter.
- Ändrat: `src/ProjectsWorkspace.jsx` och `src/projects.css`. Endast aktiv gren `byggkalk-boxar-och-fristaende-fonster-dorrar`; ingen ändring av main, Production eller ByggKalk.se.
- CI och Preview behöver köras och testas innan ändringen kan godkännas. Kontrollera särskilt befintliga öppningar, nya markeringar, decimalmått och sparning/återöppning.


## 2026-12-15 – Samla Fönster & dörrar i projektvyn
- Projektets fasadbilder och öppningsmarkeringar är den enda synliga platsen för Fönster & dörrar.
- Äldre sparade beräkningsposter av typen `openings` visas inte längre som en separat rad under Beräkningar. De dolda posterna raderas inte; sparad data lämnas orörd.
- Övriga beräkningstyper visas som tidigare.
- Fönster & dörrar-redigeraren i projektvyn öppnas nu som en dialog med fasadnamn och markeringsnummer. Mått anges i dm och omvandlas till mm först vid sparning, utan databasändring.
- Ändrat: `src/ProjectsWorkspace.jsx`, `src/projects.css`. Endast aktiv utvecklingsgren. CI pågår; Preview och användartest återstår. Ingen ändring av main, Production eller ByggKalk.se.


## 2026-12-15 – CI-tester uppdaterade efter granskning av aktuell implementation
- Fem testfel i CI granskades mot den faktiska koden. Fyra tester hade föråldrade förväntningar på Fönster & dörrar-knappens text, projektredigeringsflödet, återställning av projektval vid verktygsbyte samt filtrering/tidslinje för projekt utan slutdatum.
- Det femte testet hade ett gammalt formatkrav för tid. Den befintliga funktionen visar timmar och minuter (exempelvis 2 tim 30 min), i linje med appens beslutade tidsvisning.
- Endast testförväntningarna har uppdaterats i `src/ProjectsWorkspace.test.mjs`, `src/appStructure.test.mjs` och `src/companyInsightTimeEstimate.test.mjs`. Ingen produktionskod, affärslogik, databas eller sparad data har ändrats i denna rättning.
- Commits: `1af937c4e7c4a6b68479cbfa6a29e75ac5c9c17a`, `7dba032d98df872534456a2c38ea2f75dc31f997`, `910f9e49f960e631c04254479ba187980161c496`.
- CI-run `49663220058` startad för senaste commit; resultat inväntas. Vercel Preview är fortfarande begränsad av byggkvoten. Endast aktiv utvecklingsgren; main, Production och ByggKalk.se är orörda.


## 2026-12-15 – Återställda projektgemensamma beteckningar för fönster och dörrar
- Öppningar märks nu med separata löpande beteckningar för hela projektet: F1, F2, F3 … för fönster och D1, D2, D3 … för dörrar. Numreringen fortsätter mellan fasaderna.
- Samma beteckning visas på fasadbildens markering, i raden under bilden, i redigeringsdialogens rubrik och i PDF-underlaget.
- Beteckningen beräknas utifrån fasadernas ordning och markeringarnas befintliga nummer. Befintliga databasvärden, mått, positioner och sparade markeringar ändras inte; ingen databasmigration behövs.
- Ändrat: `src/ProjectsWorkspace.jsx` och test i `src/ProjectsWorkspace.test.mjs`. Endast aktiv gren `byggkalk-boxar-och-fristaende-fonster-dorrar`; main, Production och ByggKalk.se är orörda.
- CI och Preview ska verifieras innan användartest. Kontrollera särskilt att F-numreringen fortsätter mellan fasader, att dörrar har egen D-serie och att redigering visar samma beteckning som markeringen.


## 2026-12-16 – Dagbok: kompakt visning med hopfällbara avsnitt
- **Tid per projekt** är hopfällt som standard och kan öppnas/stängas via rubriken. Den hopfällda rubriken visar antal projekt och sammanlagd tid för vald period/filter.
- **Registreringar dag för dag** är hopfällt som standard och kan öppnas/stängas via rubriken. PDF-knappen och valet av egen PDF-period ligger kvar synliga och fungerar som tidigare.
- När avsnittet Registreringar dag för dag öppnas visas samma befintliga datumrader; varje datum kan fortfarande fällas ut individuellt och visa samma registreringar med befintliga redigera-/ta bort-åtgärder.
- Endast presentationen i `src/ProjectDiary.jsx` och `src/style.css` är ändrad. Ingen ändring av registrering, redigering, borttagning, summering, periodval, databasfrågor, sparade poster eller PDF-export. Ingen ny historikfunktion, tabell eller migrering.
- Ändringen är gjord på aktiv gren `byggkalk-boxar-och-fristaende-fonster-dorrar`. Senaste kodcommits: `6f9d952485695998b5b7fa9f3143c08cc4a61b45` (Dagbok JSX) och `03b0a739962e30882bf88a036673d5c3dba19d6a` (CSS). CI och Vercel Preview återstår; användartest krävs innan godkännande. Ingen ändring av main, Production eller ByggKalk.se.


## 2026-12-16 – Överlämningsstatus vid chattbyte (senast kontrollerad)
- Aktiv gren: `byggkalk-boxar-och-fristaende-fonster-dorrar`.
- Senaste HEAD: `f87565b1ac47616a6b48d80ca1ef027a0d28e169` (dokumentationscommit för Dagbokens kompakta visning).
- Senaste Vercel Preview för HEAD: READY, deployment `dpl_D6FqL7qNoKV2rghUbBsptsTepzph`, URL https://more-maskiner-gw0xq0elv-mhnsti-coder.vercel.app.
- Kontroll av Vercel-deployments för den aktiva grenen: inga deployment-poster i status QUEUED, BUILDING eller INITIALIZING. Det finns alltså inga väntande Preview-byggen som ska över till Vercel just nu.
- Previewn innehåller Dagbokens hopfällbara avsnitt samt de tidigare Fönster & dörrar-PDF-ändringarna eftersom de ligger före aktuell HEAD på samma gren. Användartest av dessa senaste PDF- och Dagboksvyer återstår; READY betyder byggd/deployerad, inte användargodkänd.
- CI-status för exakt HEAD `f87565b1ac47616a6b48d80ca1ef027a0d28e169` är inte verifierad i denna kontroll. Äldre CI-resultat i historiken gäller sina respektive commits.
- Äldre noteringar om att Vercel-kvoten blockerar Preview beskriver tidigare försök och ska inte tolkas som aktuell status. De behålls som historik.
- Nästa steg: användaren testar aktuell Preview, särskilt Dagbokens hopfällbara sammanfattningar/PDF-periodval och Fönster & dörrar-PDF:ens sidindelning, 2×2-bilder och sammanställningstabell. Gör inga nya ändringar innan återkoppling.


## 2026-12-16 – Startsidan byggd enligt godkänd ByggKalk-design (visuellt arbete)
- Startsidan är omarbetad för att följa den tidigare godkända designbilden: hero-bild med ByggKalk-identitet, stor Skapa Projekt-yta, tre projekt-/administrationskort, två kort för Tidsuppskattning och Sparade beräkningar samt åtta beräkningsverktyg i två kolumner.
- Visuella delar: svart grund, metallgrå kort, röda accenter/glödande ikoner, rubriklinjer och kompakt mobilanpassad layout. Projektkorten är placerade i tre kolumner på mobil enligt målbilden.
- Ändrat endast startsidans presentation: `src/HomeScreen.jsx`, startsidespecifik CSS i `src/legacy.css` och den visuella hero-bilden `src/homeHeroImage.js`. Befintliga verktygs-ID:n, onClick-callbacks, navigation, beräkningar, sparning, projektdata, databaskopplingar och övriga funktioner är inte avsiktligt ändrade.
- Aktiv gren: `byggkalk-boxar-och-fristaende-fonster-dorrar`. Senaste commit: `a7fa5b80d2ea630038e1924a55d35a35b0a8a4c0`.
- Vercel Preview READY: https://more-maskiner-gcitnuzxi-mhnsti-coder.vercel.app (deployment `dpl_4etyoVDqYm9djrCLmfoQnNmMrjr7`). Detta är Preview, inte Production.
- CI-run `49766123402`: 291 tester passerade och 2 befintliga tester misslyckades i områdena Calculation PDFs och Project workspace. Dessa två områden har inte ändrats i detta visuella arbete. CI-jobbet stoppades därför före npm build-steget; Vercel Preview-builden blev READY.
- Startsidan är inte användargodkänd ännu. Nästa steg är att användaren granskar Preview visuellt. Gör inga fler ändringar innan feedback.
- `main`, Production och ByggKalk.se är orörda.


## 2026-12-18 – Tydligare varning vid borttagning av projekt
- Bekräftelsetexten när användaren trycker på papperskorgen bredvid projektnamnet är ändrad till: **”Är du säker på att du vill ta bort projektet? Projektet och dess tillhörande innehåll kommer att tas bort permanent.”**
- Endast texten i den befintliga `window.confirm`-dialogen är ändrad. Själva `removeProject`-funktionen, `deleteProject`-anropet, bekräftelseflödet och uppdateringen efter borttagning är oförändrade.
- Åtgärden **Ta bort beräkning** och dess separata borttagningslogik är helt orörda.
- Kodcommit: `d88b54c4c991506a01c31fb80ec29a35dc8db8aa` på aktiv gren `byggkalk-boxar-och-fristaende-fonster-dorrar`.
- CI och Vercel Preview för ändringen ska verifieras innan användartest. Ingen ändring av `main`, Production eller ByggKalk.se.


## 2026-12-18 – Fritt arbetsmoment i Dagboken
- Arbetsmoment i formuläret **Registrera arbetstid** är nu ett frivilligt fritextfält. Användaren kan själv skriva exempelvis ”Rivning av tak”; fältet är inte längre beroende av arbetsmoment från sparade beräkningar.
- Dagboken hämtar inte längre arbetsmoment från `build_saved_calculations`. Nya/uppdaterade tidsregistreringar sparar texten i det befintliga fältet `work_moment_name` och sätter `work_moment_id` till `null`.
- Befintliga visningar i Dagbokens översikt och PDF fortsätter att använda `work_moment_name`. Kommentarer, datum, timmar, start/sluttid, raster, redigering och övrigt Dagboksflöde är inte avsiktligt ändrade. Ingen databasmigrering behövs.
- Regressionstest tillagt i `src/projectDiaryFreeWorkMoment.test.mjs`.
- Kodcommits: `bdbd4005a449b755efe9d2c3b4e389745b3b115d`, `f76368dfd1bb04fa8000447bb26741ae4de7738d`, `592067f593b8aa119efebd46f3c2a8e8395d3828`.
- CI och Vercel Preview ska verifieras innan användartest. Endast aktiv gren `byggkalk-boxar-och-fristaende-fonster-dorrar`; ingen ändring av `main`, Production eller ByggKalk.se.


## 2026-12-18 – Projektöverblick: arbetstid och slutlig visuell puts
- Projektöverblicken har kompletterats med arbetstidsvisning som återanvänder befintliga data och hjälpfunktioner från Våra Projekt: `get_project_diary_summary`, `buildProjectWorkTimeSummary` och `buildProjectTimeComparison`.
- Projekt med tidsuppskattning visar registrerad tid i förhållande till uppskattad tid med en diskret guldfärgad indikator. Projekt utan tidsuppskattning visar endast registrerade timmar. Projekt utan registrerad tid visar en diskret text.
- Över 100 % kapas endast den grafiska indikatorns bredd; de verkliga timvärdena visas. Inga beräkningar, sparade poster eller källfunktioner i Dagboken/Tidsuppskattning/Våra Projekt har ändrats. Projektöverblicken gör endast läsande hämtningar av befintliga uppgifter.
- Visuell puts: korta tidslinjestaplar visar inte längre avklippta statusord. Statusordet döljs när stapeln är för smal; stapelns befintliga klickfunktion och tillgängliga titel/aria-label finns kvar.
- Ändrade filer i denna etapp: `src/ProjectOverviewWorkspace.jsx` och `src/projects.css`.
- Commits: `68419e7a5eb4b56c8d30e3bb770bbf932558e957` (arbetstidsdata/visning), `f20ffa12241b968a2fa583b2adae14377c9ceafd` (CSS för arbetstidsindikatorn), `686e29c0d59281e15a0c79cbc727a7f069f74d74` (statusetiketter i korta staplar).
- Senaste Vercel Preview är READY: deployment `dpl_CgVzbLG6x5wdXC35QPdakuDgmZqL`, https://more-maskiner-ntdszna2j-mhnsti-coder.vercel.app. Användaren har testat arbetstidsvisningen och sagt att den blev bättre; efter puts av korta statusetiketter har användaren sagt ”Det blev ok”. Projektöverblicken betraktas som visuellt godkänd tills vidare.
- Endast aktiv gren `byggkalk-boxar-och-fristaende-fonster-dorrar`. Ingen merge till main, ingen Production-deploy och ingen ändring av ByggKalk.se. Ändra inget mer i Projektöverblick utan ny uttrycklig beställning.


## 2026-12-29 – Öppna frågor: ny åtkomstlänk och fast appadress
- Två möjliga förbättringar har diskuterats men är **inte beställda för implementation** och ska tills vidare betraktas som öppna utredningsfrågor:
  1. **Ny personlig engångslänk till befintlig användare:** undersök om administratör kan skicka en ny Supabase-inloggningslänk till en redan registrerad användares befintliga e-postadress, exempelvis när användaren bytt mobil eller tappat bort appadressen. Avsikten är att användaren ska komma in på samma befintliga konto med oförändrade projekt och uppgifter – inget nytt konto ska skapas.
  2. **Fast appadress `app.byggkalk.se`:** undersök om underdomänen kan kopplas till befintligt Vercel-projekt och befintlig Cloudflare/DNS-hantering utan extra kostnad eller ny miljö.
- Supabase har stöd för engångslänk/OTP-inloggning till befintliga användare, bland annat med `signInWithOtp` och `shouldCreateUser: false`. Detta är endast en teknisk möjlighet på plattformsnivå; integrationen med ByggKalks befintliga autentiseringsflöde och administratörsgränssnitt är inte granskad eller verifierad.
- Den befintliga inbjudningsfunktionen och dess redirect-inställning ska lämnas helt oförändrade. Inbjudningslänken är fortsatt avsedd för första inbjudan/aktivering; eventuell ny åtkomstlänk ska vara en separat funktion för befintliga användare.
- Tidigare read-only-kontroll visade att Vercel-projektet `more-maskiner-app` har SSO-skydd aktiverat för Vercel-domäner men undantar custom domains. `app.byggkalk.se` fanns inte då som registrerad Vercel-domän. DNS-konfigurationen i Cloudflare har inte granskats. Inga domän-, DNS-, Vercel-, Supabase- eller appinställningar har ändrats.
- **Nästa steg om frågorna tas upp igen:** först granska befintlig auth-kod och nuvarande Vercel-/Cloudflare-konfiguration read-only. Redovisa en konkret lösning, eventuella kostnader och risker innan någon implementation eller konfigurationsändring. Ingen ny Supabase-miljö, inget nytt Vercel-projekt och inga extra kostnader utan uttryckligt godkännande.
- Arbeta fortsatt endast på den aktiva utvecklingsgrenen `byggkalk-boxar-och-fristaende-fonster-dorrar`. Ändra inte `main`, Production, ByggKalk.se eller fungerande inbjudningsflöde utan uttryckligt godkännande.

## Superuser i formuläret Skapa Projekt – 2026-12-30
- `src/CreateProjectWorkspace.jsx` filtrerar nu bort global superuser från ”Medarbetare i projektet” vid skapande av nytt projekt.
- Filtreringen gäller både `company-list-members` och reservhämtningen från `company_members`.
- Vanliga användare kan fortfarande välja sig själva; endast global superuser-identitet filtreras bort via `isGlobalSuperuserUser`.
- Commit: `661e14d663fb597ebb666867b5413efed30fda76`.
- Användaren har verifierat i Preview den 2026-12-30 att Micke Stigsson inte längre visas som valbar i formuläret Skapa Projekt. Funktionen är därmed bekräftad fungerande i användartest.


## Överlämning 2026-12-30 – projektbehörigheter
Behörighetsmodellen har införts i databasen och UI på aktiv gren `byggkalk-boxar-och-fristaende-fonster-dorrar`. Alla företagsmedlemmar ska kunna se företagets projekt. Ändringar av projekt, projektanteckningar, beräkningar, dokument, fasader/foton, öppningar och projektmedlemmar kräver projektmedlemskap eller företagsrollen admin/owner. Projektmedlemmar kan lägga till/ta bort andra projektmedlemmar; UI visar inte borttagning av den egna medlemsraden. Nya projekt lägger automatiskt till skaparen. Företagsadmin kan läsa alla dagboksregistreringar, medan vanliga medlemmar bara ser sina egna. Projektöversiktens aggregerade tid och körsträcka ska fortsätta fungera.

Migrationer körda: `project_member_permissions_core` och `project_permissions_status_and_calculation_guard`. Status-RPC kontrollerar nu projektmedlem eller företagsadmin. Inga ändringar i main/Production. Testa Preview med separata konton (företagsmedlem utan projekt, projektmedlem och företagsadmin) innan release.

## 2026-12-30 – Radering av projekt och kopplade beräkningar
- Orsaken till att projektberäkningar dök upp under Sparade beräkningar efter projektradering var FK-regeln `ON DELETE SET NULL` på `build_saved_calculations(project_id, company_id)`. När projektet raderades blev beräkningarna fristående i stället för att tas bort.
- Ändrat databaskopplingen till `ON DELETE CASCADE`: beräkningar som hör till projektet raderas automatiskt och atomärt när projektet tas bort. Fristående beräkningar (`project_id IS NULL`) påverkas inte.
- Dagboksregistreringar ska bevaras. Tabellen har inget projekt-FK som raderar posterna; varje post innehåller redan `project_name` som historisk märkning. Befintlig migration `20261212141714_preserve_project_diary_after_project_deletion.sql` tar uttryckligen bort tidigare projekt-FK. Arbetstid, körsträcka och historiskt projektnamn lämnas därför kvar.
- Databasmigration körd och verifierad: `delete_project_calculations_with_project`. Samma SQL finns i `supabase/migrations/20261230143000_delete_project_calculations_with_project.sql`.
- Ingen frontendändring behövdes. Ingen befintlig beräkning eller dagboksrad raderades vid själva migreringen; CASCADE gäller först när ett projekt senare tas bort. Ändringen är på aktiv utvecklingsgrenens migrationshistorik och Supabase-databasen. Ingen ändring av main eller Vercel Production.
- Nästa test: skapa ett testprojekt, spara en projektkopplad beräkning och registrera arbetstid/körsträcka. Radera testprojektet och kontrollera att beräkningen försvinner medan dagboksraden finns kvar med ursprungligt projektnamn.


## Kalkylatorns projektval – 2026-12-30
- Kalkylatorns ”Spara till projekt”-väljare visar nu endast projekt där den inloggade användaren är registrerad som projektmedlem. Företagsmedlemmar kan fortfarande se alla projekt i Projektarkivet, men projekt de inte tillhör visas inte som sparmål.
- Företagsrollerna `admin` och `owner` får fortsatt välja samtliga företagets projekt. I superuserns medlemsförhandsvisning används medlemsbehörigheten, inte adminundantaget.
- Projektmedlemskap hämtas från `project_members` och uppdateras vid fokus/ändringar. Projektlistan i övriga delar av appen har inte filtrerats.
- Databasen har redan motsvarande skydd: `private.can_edit_project_calculation` tillåter projektkopplade beräkningar endast för projektmedlem eller företagsadmin. INSERT- och UPDATE-policyerna använder funktionen; detta verifierades i `pg_policies` 2026-12-30. Ingen ny databasändring behövdes.
- Frontendcommit: `c8a43fa69b427032eed1589df24350cd8429f986`.
- Status: implementerad på aktiv utvecklingsgren. Kräver Preview-test med vanlig medlem utan projekt, projektmedlem och företagsadmin. Ingen Production-ändring.


## Korrigering av projektval i kalkylatorn – 2026-12-30
- Första filtreringen läste `project_members` direkt från klienten. För Test Testssons konto returnerade den läsningen inte medlemsrader på grund av tabellens åtkomstpolicy, vilket gjorde att projektväljaren inte fick en korrekt medlemslista. Detta var orsaken till att G – G fortfarande visades.
- Åtgärdat genom den autentiserade RPC-funktionen `public.list_my_project_ids(p_company_id)`, som returnerar endast den inloggade användarens projekt-ID:n efter kontroll av aktivt företagsmedlemskap. Funktionen är `SECURITY DEFINER`, har tom `search_path`, kräver `auth.uid()` och kontrollerar företagsmedlemskap.
- Kalkylatorns projektväljare använder nu RPC-resultatet. Vanlig medlem får endast se egna projekt som sparmål; företagsadmin/owner behåller åtkomst till alla företagets projekt. Vid fel i behörighetsanropet visas inga projekt för vanlig medlem (fail closed).
- Databasmigration: `20261230160000_list_current_user_project_ids.sql`, applicerad i Supabase-projektet `gjjtavsxpznxcuzfoqfq`.
- Frontendcommit: `c50c1ea662a899c6f3d1bdbd37d06bba64f53729`. Migreringsfil commit: `33f132bf4c2309d29f28ba95b62214525fcad553`.
- Status: implementerad på aktiv utvecklingsgren. Preview måste testas igen med Test Testssons konto. Förväntat: `Testing – Test igen` visas, `G – G` visas inte. Ingen ändring i Production.


## Slutlig korrigering – filtrering i samtliga kalkylatorer – 2026-12-30
- Bilden från användartestet visade att staketberäkningen fortfarande skickade hela `savedProjects` till `FenceCladdingCalculator`, trots att huvudkalkylatorns `SaveDestinationPanel` använde `saveableProjects`.
- Rättat i `src/main.jsx`: `FenceCladdingCalculator`, `TimeEstimateCalculator` och `OpeningsSurvey` får nu alla `saveableProjects`, filtrerade via den säkra medlems-RPC:n. Den vanliga kalkylatorn använder samma filtrerade lista.
- Frontendcommit: `68d7e561f49c12a6090084e3a95e19ad90f829ed`.
- Tidigare databas-RPC och migrationsfil kvarstår; ingen ändring av medlemskap eller Production.
- Kräver nytt Preview-test på staketberäkningen: Test Testsson ska se Testing – Test igen men inte G – G.


## Användartest bekräftat – projektval i samtliga beräkningsverktyg – 2026-12-30
- Användaren har testat den nya Preview-versionen med Test Testssons konto och bekräftat att filtreringen nu fungerar.
- Projektet `Testing – Test igen`, där användaren är projektmedlem, visas som sparmål. `G – G`, där användaren inte är projektmedlem, visas inte.
- Bekräftat i staketberäkningen. Samma filtrerade `saveableProjects` skickas till vanlig kalkylator, staketberäkning, tidsuppskattning och Fönster & dörrar.
- Den faktiska missen var att `FenceCladdingCalculator` fortfarande fick `savedProjects` i stället för `saveableProjects`. Korrigerad i commit `68d7e561f49c12a6090084e3a95e19ad90f829ed`.
- Ändringen är verifierad i Preview av användaren. Production har inte ändrats.


## Personlig inloggningslänk använder app.byggkalk.se – 2026-12-30
- Funktionen `superuser-member-access-link` har uppdaterats så att `https://app.byggkalk.se` finns i tillåtna origins och används som `emailRedirectTo` för personliga inloggningslänkar.
- Supabase Edge Function är ACTIVE version 3 med `verify_jwt=true`. Den deployade källkoden har hämtats tillbaka och verifierats: både allowed origin och redirect pekar på app.byggkalk.se.
- Git-commit: `67eb2444a175dd0bba80421abdcf9900c52ef4e6`.
- Ingen Production- eller annan domäninställning ändrad. Behöver praktiskt verifieras genom att skicka en ny personlig länk och öppna den.

## 2026-12-31 – Beslutad prismodell och framtida debiteringsunderlag

- Prisprincip: **72 kr per aktiv debiterbar användare och månad exklusive moms**. Det finns inga fasta företagsabonnemang; företaget faktureras utifrån antalet debiterbara användare.
- De första två månaderna är kostnadsfria inom företagets första avtalsår.
- En ny användare som tillkommer under företagets första avtalsår kan få återstående kostnadsfri period, men perioden får inte förlängas in i företagets andra avtalsår. Exempel: start 1 november ger november–december kostnadsfritt och debitering från 1 januari; start 1 december ger ingen kostnadsfri månad.
- Från företagets andra avtalsår får nytillkommande användare ingen ny kostnadsfri period.
- Debiteringsöversikten ska framöver visa per företag: aktiva debiterbara användare, användare i kostnadsfri period, kommande fakturadatum och beräknat fakturaunderlag (antal × 72 kr, exkl. moms samt moms/inkl. moms).
- För att kunna följa upp och fakturera korrekt behöver systemet spara företagets avtalsstart/avtalsår samt användarnas tillkomstdatum och eventuell sista kostnadsfria dag. Månadsvisa debiteringsunderlag bör sparas som historik så att tidigare fakturaperioder inte ändras när medlemsantalet ändras.
- Detta är ett **affärsbeslut och framtida krav**, inte en implementerad funktion. Ingen kod, databas, fakturering eller Superuser-panel har ändrats i samband med beslutet. Utformning och implementation skjuts upp till ett senare tillfälle.
