# Byggkalk

Byggkalk är en mobilanpassad React/PWA för byggkalkyler och projektdokumentation. Den här versionen ersätter MÖRE Maskiner i det befintliga GitHub-repot och använder samma befintliga Supabase-projekt.

## Funktioner

- Inloggning via Supabase Auth.
- Företagsyta med rollerna owner, admin och member.
- Företagsspecifika projekt och sparade beräkningar.
- Fasadbilder i privat Supabase Storage-bucket (`project-photos`).
- Manuella markeringar av fönster och dörrar på fasadbilder, med modulmått i mm.
- PDF-/utskriftsflöde för projektdokumentation.
- Fem kalkylatorer: Materialåtgång, Virkesåtgång, Takberäkning, Trall samt Smyg och foder.
- PWA-manifest och service worker.

## Supabase

Appen ska använda det befintliga Supabase-projektet `gjjtavsxpznxcuzfoqfq` (region `eu-central-2`). Skapa inte ett nytt projekt.

Lägg in följande lokala miljövariabler i `.env.local`:

```dotenv
VITE_SUPABASE_URL=https://gjjtavsxpznxcuzfoqfq.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=DIN_PUBLISHABLE_KEY
```

Använd endast Supabase publishable key i klienten. Lägg aldrig in `service_role`-nyckeln i frontend eller i GitHub-repot.

Den befintliga databasen innehåller Byggkalks tabeller, RLS-policyer, `create_company` RPC och privata `project-photos`-bucket. Edge Function `company-invite-member` är driftsatt med JWT-verifiering.

## Kom igång

Kräver Node.js 22.12 eller senare.

```bash
npm install
npm test
npm run build
npm run dev
```

## Tester

`npm test` kör automatiska tester för kalkylmotorn och projektvalideringen. Ändra inte Excelbaserade formler utan att uppdatera kontrollfallen och regressionstesterna.

## GitHub Actions

- `ci.yml` kör tester och produktionsbygge vid push och pull request.
- `deploy-supabase.yml` kan driftsätta `company-invite-member` när dess källkod ändras. Den kräver GitHub Actions-secrets `SUPABASE_ACCESS_TOKEN` och `SUPABASE_PROJECT_REF`.

## Viktigt om migrering från MÖRE

MÖRE:s gamla publika databastabeller och profiler har tagits bort från det befintliga Supabase-projektet. Det finns nu endast ett Auth-konto kvar, som användaren själv har valt att behålla. Två gamla Storage-buckets (`interninfo-attachments` och `machine-photos`) samt flera äldre Edge Functions finns fortfarande kvar i Supabase och är inte en del av Byggkalk-appen. De ska inte återinföras i klientkoden.

## Kvar att verifiera

- Fullt produktionsbygge i miljö med npm-registry-åtkomst.
- Inloggning och företagsskapande i riktig webbläsare.
- Inbjudan av medarbetare.
- Projekt, bilduppladdning, markeringar och PDF på iPhone.
- Behörigheter mellan två separata testföretag.
