# Byggkalk 0.9.3 – status

## Genomfört
- Återställt den ursprungliga beräkningsmotorn från Byggkalkyl-prototypen som dokumenterats mot `Hjälpmedel för uträkningar(1).xlsm`.
- Återställt material- och blocktabeller via `sourceWorkbookTables.json` och automatiska jämförelsetester.
- Återställt åtta kalkylområden: materialåtgång, virkesåtgång, tak, trall, smyg/foder, löpmeter till kubik, procent/rabatt och leverantörsjämförelse.
- Behållit skillnaden mellan Excelresultat och inköpsförslag.
- Projektarkiv med fasadbilder, numrerade öppningsmarkeringar och manuella modulmått.
- Företagsinloggning, medlemskap och molnsparade beräkningar.
- Privat bildlagring och RLS för företagets projekt.
- Responsivt gränssnitt och PWA-stöd.

## Senaste ändringar i 0.9.3
- Justerat iOS PWA: tagit bort viewportbaserade höjdkrav på dokumentets huvudskal för att undvika att viewportförändringar återställer scrollposition.
- Återställt Apple touch icon till PNG-format som stöds av iOS.
- Zoom-/scrollbeteendet är fortfarande inte verifierat på fysisk iPhone och markeras inte som löst.
- Bytt appikonen till en sammanhållen byggkalkylsymbol i svart, rött och metalliskt guld: hus/byggnad, ritning och miniräknare.
- Uppdaterat PWA-manifestets ikonreferens och färgtema.
- Dokumenterat att iOS-hemskärmsappens zoom-/scrollåterställning fortfarande är ett öppet fel; ingen lösning markeras som verifierad.

## Senast verifierat
- Senaste bekräftade automatiska testkörning: 35 tester godkända.
- Senaste bekräftade `npm run build`: godkänd.
- Ikon- och manifeständringarna i denna version måste byggas och kontrolleras i preview innan de betraktas som verifierade.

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
