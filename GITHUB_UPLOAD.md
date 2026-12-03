# Byggkalk – uppdatering av befintligt GitHub-repo

Den här mappen ersätter MÖRE Maskiner-koden i det befintliga repot. Behåll samma repository; skapa inte ett nytt.

## Innehåll

- `src/` – Byggkalks React-app och kalkylmotor.
- `public/` – PWA-ikoner, manifest och service worker.
- `supabase/functions/company-invite-member/` – källkod för Byggkalks inbjudningsfunktion.
- `supabase/migrations/` – migration för namn på företagsmedlemmar.
- `.github/workflows/` – automatiska tester/bygge och deploy av Byggkalks Edge Function.

## Viktigt före uppladdning

- Ladda inte upp `.env.local`, `node_modules/` eller `dist/`.
- Behåll `.env.example` som mall.
- GitHub Actions behöver hemligheterna `SUPABASE_ACCESS_TOKEN` och `SUPABASE_PROJECT_REF` om Edge Function ska driftsättas automatiskt.
- Hostingmiljön behöver `VITE_SUPABASE_URL` och `VITE_SUPABASE_PUBLISHABLE_KEY`.
- Lägg aldrig `service_role`-nyckeln i appen eller i GitHub.

## Lokal kontroll

```bash
npm install
npm test
npm run build
```

27 automatiska tester passerade när paketet förbereddes. Produktionsbygget måste köras i en miljö där npm-beroendena kan installeras.
