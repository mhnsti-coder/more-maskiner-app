[object Object]

## 2026-12-15 – Redigera namn på användarkonto i Superuser
- Superuser-panelen får en separat **Ändra namn**-åtgärd bredvid kontots visningsnamn. Namnet valideras som obligatoriskt och högst 120 tecken.
- Ändringen sparas i Supabase Auth `user_metadata.full_name` och synkroniseras till samtliga befintliga `company_members.full_name`-rader för användaren, så namnet blir konsekvent i Superuser och företagets medlemsvyer.
- E-post, telefonnummer, företagskopplingar, roller, projektmedlemskap och övriga kontouppgifter påverkas inte.
- Ändrade filer: `src/SuperuserPanel.jsx` och `supabase/functions/superuser-admin/index.ts`. Kräver CI samt deploy av Edge Function och Preview innan praktiskt test. Endast aktiv utvecklingsgren; ingen Production-deploy eller merge till main.
