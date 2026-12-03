# Byggkalk – utvecklingsstatus 0.9.1

## Inlagt i GitHub
- Byggkalks huvudvy med kalkylatorflöde och sparade beräkningar.
- Fyra aktiva kalkylområden i den aktuella huvudvyn: materialåtgång, tak, trall samt smyg/foder.
- Projektarkiv med fasadfoton och manuella markeringar för fönster/dörrar.
- Supabase-inloggning, företagsyta och medlemsinbjudan.
- Databasmigration för företag, projekt, öppningar, kalkyler, RLS och privat bildbucket.
- Grundläggande CI för tester och produktionsbygge.

## Viktigt – inte produktionsklart
- Beräkningsmotorn som förts över till GitHub är en förenklad arbetsversion och är ännu inte verifierad mot originalarbetsbokens samtliga formler. Den får inte betraktas som slutgiltig mängdberäkning.
- Virkesåtgångsvyn och alla ursprungliga tabellgrupper är ännu inte fullt återställda i huvudvyn.
- Supabase-migrationerna är inlagda i repot men har inte körts mot projektet från denna arbetsgång.
- Inloggning, företagsskapande, inbjudan, bildflöde, RLS och PDF-utskrift behöver verifieras i en riktig miljö.
- GitHub Actions har tidigare rapporterat byggfel i huvudvyn. En korrigerad version är incheckad; slutlig CI-status behöver kontrolleras.

## Supabase
- Projektref: gjjtavsxpznxcuzfoqfq.
- Använd endast Supabase publishable/anon-nyckel i klienten. Service role-nyckeln får endast finnas som Edge Function-secret.
- Kör migrationerna i datumordning innan appen används med riktiga konton.

## Nästa tekniska steg
1. Återställ den exakta beräkningsmotorn och regressionstesterna från originalarbetsboken.
2. Slutför och kontrollera samtliga kalkylatorer och projektflöden.
3. Kör CI tills både tester och produktionsbygge är gröna.
4. Kör Supabase-migrationer och verifiera RLS/Storage/Edge Function.
5. Testa på iPhone innan driftsättning.
