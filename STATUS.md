# Byggkalk 0.9.5 – status

## Aktuell produktomfattning

Aktiva kalkylfunktioner:
- Materialåtgång
- Virkesåtgång
- Takberäkning
- Trall
- Smyg och foder

Övrig aktiv funktion:
- Fönster och dörrar – visuell fasaddokumentation med foton, markeringar och modulmått. Denna funktion är skild från smyg- och foderberäkningen.

Kubikberäkning, procentberäkning och leverantörsjämförelse ingår inte i produktomfattningen. Äldre prototypkod och tester för dessa områden kan finnas kvar i repot, men de ska inte tas med i produktens navigering, användarmanual eller fortsatta kvalitetssäkring. Kodstädning av dessa delar kräver separat kontroll av beroenden.


## Genomfört
- Återställt den ursprungliga beräkningsmotorn från Byggkalkyl-prototypen som dokumenterats mot `Hjälpmedel för uträkningar(1).xlsm`.
- Återställt material- och blocktabeller via `sourceWorkbookTables.json` och automatiska jämförelsetester.
- Historiskt återställd prototypkod innehåller även kubik, procent/rabatt och leverantörsjämförelse. Dessa tre delar är uttryckligen exkluderade från ByggKalks aktuella produktomfattning och ska inte presenteras eller kvalitetssäkras som aktiva funktioner.
- Behållit skillnaden mellan Excelresultat och inköpsförslag.
- Projektarkiv med fasadbilder, numrerade öppningsmarkeringar och manuella modulmått.
- Företagsinloggning, medlemskap och molnsparade beräkningar.
- Privat bildlagring och RLS för företagets projekt.
- Responsivt gränssnitt och PWA-stöd.

## Dokumentation och gränssnitt – pågående
- Första utkastet till användarmanual finns i `ANVANDARMANUAL.md` och är länkat från README.
- Manualen beskriver de sex aktiva funktionerna och skiljer smyg/foderberäkningen från den visuella fasaddokumentationen.
- Startsida och sidomeny har nu samma ordning för Smyg & foder och Fönster & dörrar.
- Beskrivningen av Fönster & dörrar har förtydligats så att den inte ger intryck av att funktionen är en foderkalkyl.
- Skärmbilder från aktuell, verifierad testversion återstår. Manualen är därför fortfarande ett arbetsutkast.

## Senaste ändringar i 0.9.5
- Lagt till lokal viewportdiagnostik som aktiveras med `?bkdiag=1` i webbadressen.
- Panelen visar visningsläge, scrollY, dokumenthöjd samt `visualViewport`-höjd, bredd, skala och offset. Ingen diagnostik skickas till server eller extern tjänst.
- Diagnostiken kan stängas med knappen Stäng och påverkar inte appens beräknings- eller företagsdata.

## Ändringar i 0.9.4
- Publicerat `icon.svg`, `apple-touch-icon.png` och `manifest.webmanifest` i Vites `public/`-katalog. Tidigare låg originalen i projektroten och kopierades därför inte automatiskt till byggresultatet.
- Skapat Apple touch icon som 180 × 180 PNG från samma SVG-symbol som används av appen.
- Uppdaterat versionshistorik, README och paketversion till 0.9.4.
- iOS zoom-/scrollproblemet är fortfarande öppet och inte verifierat på fysisk iPhone.

## Senast verifierat
- GitHub Actions CI för 0.9.4, körning #127 på commit `a8c510ed8b21d45768b5cabc5635553825e98e57`: godkänd.
- GitHub Actions CI körning #135: `npm install`, `npm test` och `npm run build` godkända för commit `ba4a4d73c9f45955480dcc00908f478077208f7b`.
- Vercel Git-integrationen är verifierad: den skapade automatiskt preview `more-maskiner-efomil2am-mhnsti-coder.vercel.app` från commit `0c498f9`.
- Previewn ligger fortfarande efter aktuell testgrens-HEAD (`ba4a4d7`); senaste 0.9.5-preview återstår att verifiera. Ingen manuell deploy har gjorts.
- `npm test` och `npm run build`: båda godkända i samma CI-körning.
- Previewkontroll av den samlade 0.9.5-versionen och manuell iPhone-verifiering är kvar.

## Kvar före skarp användning
- Undersök och verifiera iPhone PWA:s zoom-/scrollproblem på fysisk enhet.
- Manuellt test av registrering/inloggning och företag på iPhone.
- Testa inbjudan och roller med minst två separata testkonton.
- Testa uppladdning av fasadfoto, signerad visning och borttagning.
- Kontrollera utskrift/PDF från iPhone och desktop.
- Gå igenom representativa kalkylfall sida vid sida med originalarbetsboken.
- Granska kritisk npm-sårbarhet innan produktionsrelease.

## Viktiga begränsningar
- Resultaten är mängdberäkningar, inte ersättning för projektets handlingar eller yrkesmässig kontroll.
- Extra reglar kring öppningar, hörnförstärkningar, kortlingar, dubbelreglar, syll och hammarband läggs inte automatiskt till om de inte uttryckligen ingår i källformeln.
- VBA-koden i originalarbetsboken är inte avkodad; appen har en separat utskriftsfunktion.
- Supabase-databasen är redan etablerad. Kör inte om en generell baslinjemigration mot det befintliga projektet.

## Säkerhet
- Endast publishable/anon-nyckel i klienten.
- Service role-nyckel endast som Edge Function-secret.
- Bilder ligger i privat bucket.

## Kvar att bygga om
- Interninfo och privata meddelanden är inte portade. De gamla MÖRE-tabellerna finns inte längre i Byggkalk-databasen.
- Pushfunktionerna i Supabase finns kvar som Edge Functions, men måste granskas och anpassas till Byggkalks företagsisolering innan de används.
- Bilagor för kommunikation kräver separat företagsäker lagringsstruktur och RLS.


## Databas- och integrationsgranskning – 2026-12-03

Read-only-granskning av Supabase-projektet `More-maskiner` och appkoden på arbetsgrenen. Inga databas- eller kodändringar gjordes i samband med granskningen.

### Bekräftat i Supabase
- Projektet är aktivt och databasen svarar.
- ByggKalk-tabellerna finns: `companies`, `company_members`, `projects`, `project_photos`, `project_openings`, `build_saved_calculations`, `build_material_rules` och `app_release_notes`.
- RLS är aktiverat på samtliga granskade ByggKalk-tabeller.
- ByggKalk-migrationerna till och med `create_app_release_notes` är registrerade.
- Privat Storage-bucket `project-photos` finns med 20 MB filgräns och tillåtna bildformat JPEG, PNG, WebP, HEIC och HEIF.
- `build_material_rules` innehåller 60 aktiva rader för åtta kategorier.
- Företagsfunktionerna `create_company`, `private.is_company_member`, `private.can_manage_company` och `private.is_company_owner` finns.
- RLS-policyer finns för företagsmedlemskap, projekt, projektbilder, öppningsmarkeringar, sparade beräkningar och Storage-objekt.

### Integrationsfynd som behöver åtgärdas eller verifieras
1. **Materialreglerna hämtas inte från databasen i den nuvarande kalkylvyn.** `src/main.jsx` importerar `MATERIAL_TABLES` och `BLOCK_TABLES` från `calculationEngine.js`, där tabellerna är hårdkodade. Databasens 60 rader finns alltså på plats men är ännu inte appens aktiva datakälla. Innan de kopplas in måste schema och samtliga materialvärden jämföras mot Excel och befintlig beräkningsmotor.
2. **Två visuella flöden för fönster och dörrar finns parallellt.** Startsidesverktyget `Fönster & dörrar` öppnar `OpeningsSurvey.jsx`, som sparar foton och mått lokalt i IndexedDB och inte synkar till molnet. Separata `Projektarkiv` använder `ProjectsWorkspace.jsx` och `projectStore.js` för molnlagring i Supabase. Båda kan dokumentera fasader och öppningar. Produktflödet behöver beslutas innan någon av dem tas bort eller byggs om.
3. **Projektfoto är en tvåstegsoperation.** `saveFacade` laddar först upp filen till Storage och skapar sedan raden i `project_photos`. Koden försöker ta bort Storage-filen om databasinsättningen misslyckas. Detta behöver testas med riktiga testkonton och bilder, inklusive borttagning och signerad läs-URL.
4. **RLS är granskad på policynivå men inte verifierad med separata användarsessioner.** Testa två företag och användare med rollerna owner, admin och member. Kontrollera att ett företag aldrig kan läsa, ändra eller ta bort ett annat företags data eller bilder.
5. **Supabase Advisors visar kvarstående varningar:** läckta lösenord är inte blockerade i Auth; en RLS-policy för `app_release_notes` kan optimeras; `pg_net` ligger i `public`; tio främmande nycklar saknar täckande index. Tre index rapporteras som oanvända. Dessa ska bedömas var för sig innan ändringar görs.
6. **Äldre MÖRE Storage-buckets och Edge Functions finns fortfarande.** `machine-photos` är publik och flera gamla maskin-/reservationsfunktioner finns kvar. De ska inventeras och bedömas för avveckling eller fortsatt behov, inte raderas utan beroendekontroll.

### Nästa säkra arbetssteg
- Bestäm ett enda avsett arbetsflöde för fasadbilder och öppningsmarkeringar.
- Jämför databasens 60 materialregler mot källarbetsboken och bestäm därefter om appen ska läsa dem dynamiskt.
- Genomför behörighetstester med två separata testföretag och konton.
- Testa uppladdning, visning och borttagning av foton.
- Prioritera Auth-varningen om läckta lösenord före skarp användning.
- Gör ingen destruktiv databasstädning innan beroenden för gamla funktioner och buckets är kartlagda.
