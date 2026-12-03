# Byggkalk 0.9.1

Byggkalk är ett digitalt arbetsverktyg för mindre byggföretag. Appen använder företagets gemensamma Supabase-arbetsyta för projekt, fasadbilder och sparade kalkyler.

## Kalkylatorer
1. Materialåtgång – 19 material- och blockgrupper från arbetsboken.
2. Virkesåtgång – flera väggar/gavlar, fem virkesgrupper och separat regelberäkning.
3. Takberäkning – takpannor, pallar, nock, ströläkt, bärläkt och råspont.
4. Trall – fem brädlängder, bjälkar och tre skruvtyper.
5. Smyg och foder – upp till 25 fönster-/dörrrader.
6. Lpm till kubik.
7. Procent och rabatt.
8. Projekt- och leverantörsjämförelse inklusive frakt.

## Projekt
- Skapa projekt med kund, adress och anteckningar.
- Lägg till fasadfoton från mobil eller dator.
- Sätt numrerade markeringar för fönster och dörrar direkt på fotot.
- Registrera modulbredd och modulhöjd manuellt i millimeter.
- Spara projektinformation i företagets gemensamma arbetsyta.

## Beräkningsprincip
Originalarbetsboken `Hjälpmedel för uträkningar(1).xlsm` är källa för tabeller och formler. Beräkningsmotorn skiljer på Excelresultat och rekommenderad inköpsmängd. Källvärden och avrundningsordning ska inte ändras tyst. Se regressionstesterna i `src/calculationEngine.test.mjs`.

## Teknik
- React + Vite.
- Supabase Auth, Postgres, Row Level Security och privat Storage-bucket.
- Företagsmedlemskap med roller.
- PWA-stöd för mobil.
- Service role-nyckeln används endast på serversidan i Edge Function.

## Lokal utveckling
Skapa `.env.local` från `.env.example` och ange Supabase URL samt publishable key.

```bash
npm install
npm test
npm run dev
npm run build
```

## Verifiering
Senaste GitHub Actions-körningen: 35 tester godkända och Vite produktionsbygge godkänt. Detta verifierar tester och kompilering, inte ett fullständigt manuellt test av varje flöde på iPhone.


## Appskal och administration
- Startsidan visar kalkylatorer, projektarkiv och sparade beräkningar. Medlemsadministration och utloggning ligger inte längre som startsideskort.
- Företagets medlemmar hanteras via Adminmenyn: ägare kan ändra roller och ta bort icke-ägare; administratörer kan hantera medarbetare enligt databasens RLS-regler.
- Installerad PWA identifierar sig som Byggkalk i webbmanifestet.

## Funktioner under fortsatt utveckling
Interninfo, privata meddelanden och pushflöden från den tidigare MÖRE-appen är ännu inte inkopplade i Byggkalk. Den aktiva Byggkalk-databasen innehåller inte de gamla kommunikationstabellerna. De behöver därför byggas om med företagsisolering och egna RLS-regler innan de kan aktiveras.
