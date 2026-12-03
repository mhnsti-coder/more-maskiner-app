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
