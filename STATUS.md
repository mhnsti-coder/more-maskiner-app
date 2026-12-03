# Byggkalk 0.9.1 – status

## Genomfört
- Återställt den ursprungliga beräkningsmotorn från Byggkalkyl-prototypen som dokumenterats mot `Hjälpmedel för uträkningar(1).xlsm`.
- Återställt samtliga material- och blocktabeller via `sourceWorkbookTables.json` och automatiska jämförelsetester.
- Återställt åtta kalkylområden: materialåtgång, virkesåtgång, tak, trall, smyg/foder, löpmeter till kubik, procent/rabatt och leverantörsjämförelse.
- Behållit skillnaden mellan Excelresultat och inköpsförslag.
- Projektarkiv med fasadbilder, numrerade öppningsmarkeringar och manuella modulmått.
- Företagsinloggning, medlemskap och molnsparade beräkningar.
- Privat bildlagring och RLS för företagets projekt.
- Responsivt gränssnitt och PWA-stöd.

## Senast verifierat i GitHub Actions
- 31 automatiska tester godkända.
- `npm run build` godkänt.
- Produktionsfiler skapades i `dist/`.

## Kvar före skarp användning
- Manuellt test av registrering/inloggning och företag på iPhone.
- Testa inbjudan och roller med minst två separata testkonton.
- Testa uppladdning av fasadfoto, signerad visning och borttagning.
- Kontrollera utskrift/PDF från iPhone och desktop.
- Gå igenom representativa kalkylfall sida vid sida med originalarbetsboken.
- Konfigurera och verifiera faktisk webbpublicering/domän om den ska användas externt.

## Viktiga begränsningar
- Resultaten är mängdberäkningar, inte ersättning för projektets handlingar eller yrkesmässig kontroll.
- Extra reglar kring öppningar, hörnförstärkningar, kortlingar, dubbelreglar, syll och hammarband läggs inte automatiskt till om de inte uttryckligen ingår i källformeln.
- VBA-koden i originalarbetsboken är inte avkodad; appen har en separat utskriftsfunktion.
- Supabase-databasen är redan etablerad. Kör inte om en generell baslinjemigration mot det befintliga projektet.

## Säkerhet
- Endast publishable/anon-nyckel i klienten.
- Service role-nyckel endast som Edge Function-secret.
- Bilder ligger i privat bucket.


## Senaste arbete på testgrenen
- Flyttat medlemsadministrationen från startsidans genvägar till Adminmenyn.
- Kompletterat medlemslistan med rolländring för ägare samt borttagning enligt befintliga RLS-behörigheter.
- Rensat startsidan från medlems- och utloggningskort; utloggning finns kvar i navigeringen.
- Uppdaterat webbmanifestets namn och beskrivning till Byggkalk.
- Uppdaterat navigeringens produktnamn till Byggkalk.
- Lagt till strukturtester för dessa ändringar.

## Kvar att bygga om
- Interninfo och privata meddelanden är inte portade. De gamla MÖRE-tabellerna finns inte längre i Byggkalk-databasen.
- Pushfunktionerna i Supabase finns kvar som Edge Functions, men måste granskas och anpassas till Byggkalks företagsisolering innan de används.
- Bilagor för kommunikation kräver separat företagsäker lagringsstruktur och RLS.
