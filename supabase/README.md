# Supabase – Byggkalk

Byggkalk använder det befintliga Supabase-projektet `gjjtavsxpznxcuzfoqfq` (tidigare MÖRE Maskiner). Ingen ny Supabase-instans ska skapas.

Databasen har Byggkalks företags-, medlems-, projekt-, bild-, öppnings- och kalkyltabeller med RLS. Den privata Storage-bucketen `project-photos` används av appen. RPC-funktionen `create_company` skapar en företagsyta och ägarmedlemskap.

Edge Function `company-invite-member` är aktiv, version 3, med JWT-verifiering. Källkoden finns i `functions/company-invite-member/index.ts`.

MÖRE:s gamla publika databastabeller och `profiles`-tabellen har tagits bort. De gamla Storage-buckets `interninfo-attachments` och `machine-photos` och äldre MÖRE Edge Functions finns fortfarande kvar i Supabase, men används inte av Byggkalk.

Klientappen får endast använda Supabase publishable key. `SUPABASE_SERVICE_ROLE_KEY` används endast som serverhemlighet i Edge Function och får aldrig exponeras i frontend.
