# Byggkalk – utvecklingsstatus 0.9.1

## Inlagt i GitHub
- Byggkalks huvudvy och fem kalkylområden: materialåtgång, virkesåtgång, tak, trall samt smyg/foder.
- Projektarkiv med fasadfoton och manuella markeringar för fönster och dörrar.
- Manuell registrering av modulbredd och modulhöjd i millimeter.
- Supabase-inloggning, företagsyta och medlemsinbjudan.
- Företagsgemensamt arkiv för sparade beräkningar.
- Responsiv mörk design för mobil och desktop.
- CI för tester och produktionsbygge.

## Verifierat
- GitHub Actions: tester och produktionsbygge har passerat på den korrigerade appversionen.
- 8 automatiska tester finns i repot.
- Supabase-projektet `gjjtavsxpznxcuzfoqfq` är aktivt.
- Live-databasen innehåller redan Byggkalks företag-, projekt-, öppnings-, bild- och kalkylschema med RLS.
- 60 aktiva materialregler finns i `build_material_rules`.
- Företagsinbjudan finns redan driftsatt som Edge Function version 3.
- RLS-policyn för fasadbildsuppladdning hade ett felaktigt sökvägsuttryck. Det är nu korrigerat i Supabase och verifierat mot `pg_policies`. Matchande migrationsfiler finns i repot.

## Kvar före produktionsklar
- Beräkningsmotorn i GitHub är ännu en förenklad arbetsversion. Den är inte verifierad mot originalarbetsbokens samtliga formler och ska inte användas som slutgiltigt mängdfacit.
- Alla ursprungliga materialgrupper och detaljregler från arbetsboken är inte återställda i huvudvyn.
- De kompletta regressionstesterna från originalarbetsboken behöver återföras.
- Inloggning, företagsskapande, inbjudan, bildflöde, PDF och behörigheter behöver provas i riktig iPhone-webbläsare med testkonto.
- Supabase-projektet är redan migrerat. Kör inte om någon generell schema-baslinje mot det befintliga projektet.

## Säkerhetsnoteringar
- Endast Supabase publishable/anon-nyckel får ligga i klienten.
- Service role-nyckeln ska endast finnas som Edge Function-secret.
- Projektbilder ligger i privat bucket och nås via signerade URL:er.

## Nästa tekniska steg
1. Återställ den exakta beräkningsmotorn och samtliga tabeller från originalarbetsboken.
2. Återför regressionstester och verifiera varje kalkylområde mot källfilen.
3. Prova inloggning, företag, inbjudan, bilder och behörigheter i iPhone.
4. Verifiera PDF-utskrift och slutlig driftsättning.
