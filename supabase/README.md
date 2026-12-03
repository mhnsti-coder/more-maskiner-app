# Supabase-konfiguration för Byggkalk

Byggkalk använder befintligt projekt `gjjtavsxpznxcuzfoqfq` i region `eu-central-2`. Skapa inte ett nytt projekt.

Klientkonfigurationen använder `VITE_SUPABASE_URL` och `VITE_SUPABASE_PUBLISHABLE_KEY`. Lägg aldrig service-role-nyckeln i klienten eller GitHub.

Databasens tabeller, RLS-policyer och privata `project-photos`-bucket är redan etablerade i projektet. Migrationer i denna katalog dokumenterar schemaändringar som hör till Byggkalk.
