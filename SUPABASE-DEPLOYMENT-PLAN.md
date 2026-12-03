# Supabase – säker driftsättningsordning

Senast verifierad: 2026-12-04
Projekt: `gjjtavsxpznxcuzfoqfq` (`More-maskiner`)
Arbetsgren: `byggkalk-boxar-och-fristaende-fonster-dorrar`

## Viktiga spärrar

- Detta dokument är en förberedelseplan, inte ett godkännande att ändra live.
- Ingen migration, Edge Function-deploy, Auth-inställning eller produktionspublicering får utföras utan separat uttryckligt godkännande.
- Kör inte migrationsfilerna manuellt om Supabase CLI-migreringshistorik används. Kontrollera först att versionshistoriken och filerna stämmer.
- Ta inte bort eller ersätt befintliga data, policies eller funktioner utanför de uttryckliga ändringarna nedan.
- Vercel Preview är en separat spärr och påverkas inte av att Supabase är uppdaterat.

## Nuläge som måste beaktas

- Live-databasen innehåller Interninfo-grunden från `20261203050000_interninfo_company_isolation`.
- Live saknar ännu `20261204010000_interninfo_recipients` och `20261204020000_superuser_presence`.
- Live `company-invite-member` är äldre än källkoden i arbetsgrenen.
- Live `interninfo-push` saknar författar- och mottagarkontrollerna i arbetsgrenskoden.
- Live Storage har en äldre permissiv policy `Staff can view Interninfo attachment files`. Den måste tas bort; permissiva policies kombineras med OR och en ny restriktiv policy skulle annars inte begränsa åtkomsten.
- Arbetsgrensmigreringen `20261204010000` tar bort den gamla policyn och skapar mottagarstyrd läsning av både inlägg, metadata och Storage-objekt.
- `user-presence` behöver tabellen från `20261204020000`. Tabellen ger ingen direkt åtkomst för `anon` eller `authenticated`; service_role får åtkomst.
- Live `is_superuser()` och `record_superuser_audit(...)` har granskats. De kontrollerar superuser-status i funktionskroppen. Ändra inte deras grants som del av denna deploy utan separat beslut.

## Rekommenderad ordning

### Fas 0 – frys och förkontroll

1. Kontrollera att PR #2 fortfarande är öppen och att deploy sker från avsedd arbetsgren/commit.
2. Kontrollera GitHub Actions på exakt HEAD: både push- och PR-körning ska ha lyckats med `npm install`, `npm test` och `npm run build`.
3. Kontrollera att inga andra personer eller processer samtidigt ändrar Supabase-projektet.
4. Exportera/säkerhetskopiera databasens schema och kontrollera att återställningsväg finns.
5. Läs Supabase migration history och jämför mot migrationsfilerna. Bekräfta att `20261203050000` redan är registrerad som applicerad och att de två nya versionerna saknas. Om historiken inte stämmer: avbryt och utred; kör inte om grundmigrationen.
6. Kontrollera befintliga policies och bucketens konfiguration. Bucket `interninfo-attachments` ska vara privat.

### Fas 1 – mottagarstyrning och bilagesäkerhet

Applicera endast `supabase/migrations/20261204010000_interninfo_recipients.sql`.

Denna migration:
- lägger till `recipient_user_ids` med tom array som standard (tom array betyder hela företaget);
- begränsar läsning av inlägg till författaren, alla medlemmar vid företagsinlägg eller utpekade mottagare;
- kontrollerar att valda mottagare är medlemmar i samma företag;
- gör bilagemetadata och Storage-läsning beroende av samma mottagarregel;
- tar bort den gamla breda Storage-policyn `Staff can view Interninfo attachment files`.

Efter migrationen – verifiera innan nästa fas:
- kolumnen finns och standardvärdet är tom array;
- policy `Staff can view Interninfo attachment files` saknas;
- endast `Interninfo recipients can read attachments` ger SELECT för bucketens bilagor (utöver eventuella andra uttryckligen granskade, snäva policies);
- företagsposter med tom mottagarlista kan läsas av företagets medlemmar;
- riktade poster och deras metadata/objekt kan läsas av författaren och valda mottagare men inte av andra medlemmar;
- användare i annat företag får ingen åtkomst;
- befintliga poster behåller företagssynlighet genom tom standardlista.

### Fas 2 – närvarotabell

Applicera `supabase/migrations/20261204020000_superuser_presence.sql`.

Verifiera:
- tabellen `public.user_presence_sessions` finns;
- RLS är aktiverat;
- `anon`, `authenticated` och `public` saknar tabellbehörigheter;
- `service_role` har nödvändiga behörigheter;
- unik nyckel `(user_id, session_key)` och aktivitetsindex finns.

### Fas 3 – Edge Functions

Deploya efter att båda migrationerna verifierats:

1. `company-invite-member` – ersätt den äldre live-versionen med arbetsgrenskoden. Den har strikt originlista, autentiseringskontroll, rollkontroll, validering och paginerad sökning efter befintliga konton.
2. `interninfo-push` – deploya först efter Fas 1. Den läser `recipient_user_ids`, kontrollerar att anroparen är författaren och skickar endast till medlemmar som får läsa inlägget.
3. `user-presence` – deploya först efter Fas 2. Listning kräver `is_superuser()`; heartbeat/signout är bundna till den inloggade användarens ID och sessionsnyckel.

Kontrollera innan deploy:
- Edge Function secrets finns: `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`.
- För push: `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`.
- Redirect-/CORS-origin för den aktuella testmiljön är rätt. Ändra inte till wildcard.
- Deploya inte hemligheter eller service-role-nycklar till klientkod.

### Fas 4 – verifiering efter deploy

Kör kontroller med separata testkonton för minst:
- företagsägare/administratör;
- vanlig medlem som är mottagare;
- vanlig medlem som inte är mottagare;
- medlem i ett annat företag;
- global superuser.

Kontrollera:
- inbjudan av nytt konto och befintligt konto;
- att endast ägare kan bjuda in administratör;
- Interninfo till hela företaget;
- riktad Interninfo till en eller flera personer;
- att icke-mottagare inte kan läsa inlägg, bilagemetadata eller ladda ned bilagor genom direkt Storage-anrop;
- att push går endast till tillåtna mottagare och inte skickas av en annan admin än inläggets författare;
- heartbeat, signout och superuser-närvarolista;
- felhantering när push saknar VAPID-konfiguration.

Dokumentera faktiska resultat. Markera inte funktioner som verifierade enbart för att deployen lyckades.

## Återställning / avbrott

- Om Fas 1 misslyckas: avbryt före Fas 2 och Edge Functions. Återställ inte den gamla breda Storage-policyn som genväg.
- Om en Edge Function deploy misslyckas: lämna redan verifierad databas i fred, återställ endast funktionen till dokumenterad tidigare version om det finns ett tydligt behov och separat godkännande.
- Om åtkomsttest visar att en icke-mottagare kan läsa en riktad bilaga: stoppa fortsatt test och åtgärda policyn innan funktionen används.
- Spara migrationslogg, funktionsversioner och testresultat i releaseanteckningar.

## Vad som fortfarande är separat

- Vercel Hobby build-rate limit har tidigare blockerat Preview-deploy. Supabase-ändringarna skapar inte en ny Vercel Preview.
- PR #2 ska inte mergas och `main` ska inte ändras utan separat godkännande.
- Inga manuella kalkyltester ska göras om; de är redan utförda och dokumenterade i `TESTPLAN-VERCEL.md`.
