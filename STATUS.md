# Byggkalk – status 0.9.1

## Riktning

Byggkalk ersätter MÖRE Maskiner i det befintliga GitHub-repot och använder samma Supabase-projekt. MÖRE:s gamla maskinfunktioner ska inte finnas i Byggkalks frontend.

## Genomfört

- Byggkalks fem kalkylatorer och Excelbaserade beräkningsmotor.
- Supabase Auth, företagsyta och medlemsroller.
- Projekt, fasadbilder och manuella fönster-/dörrmarkeringar.
- Sparade beräkningar i företagsgemensam databas.
- Privat `project-photos`-bucket.
- `create_company` RPC.
- `company-invite-member` Edge Function, version 3, med JWT-verifiering.
- Rättat medlemsvyn så att den inte längre frågar efter borttagna MÖRE-tabellen `profiles`.
- Lagt till `company_members.full_name`; namn sparas vid skapande/inbjudan i stället för att läsa den gamla profiltabellen.
- Lagt till CI- och Edge Function-deploy-workflows för GitHub.
- 27/27 automatiska tester passerar.

## Supabase

- Projekt: `gjjtavsxpznxcuzfoqfq`.
- Status: ACTIVE_HEALTHY.
- Publika Byggkalk-tabeller har RLS aktiverat.
- Endast ett Auth-konto finns kvar enligt senaste kontrollen.
- MÖRE:s gamla publika tabeller är borttagna.
- Gamla Storage-buckets `interninfo-attachments` och `machine-photos` finns fortfarande kvar och behöver tas bort via Storage-gränssnittet om användaren vill rensa även dessa.
- Äldre MÖRE Edge Functions finns fortfarande kvar i Supabase; de används inte av Byggkalk.

## Teststatus

- `npm test`: 27/27 godkända.
- `npm run build`: inte verifierat i denna arbetsmiljö eftersom installation av npm-beroenden fastnade mot npm-registret. GitHub Actions är konfigurerat att köra bygget i GitHubs miljö.
- Inloggning, företagsskapande, inbjudan, bildflöde och PDF behöver fortfarande provas i riktig iPhone-webbläsare.

## Viktiga beräkningsregler

- Originalarbetsbokens formler ska bevaras.
- Excelvärden och alternativa inköpsförslag visas separat.
- Ingen automatisk bildmätning.
- Ingen automatisk extra regel runt öppningar, hörnförstärkning eller kortlingar.
- Inget ERP eller leverantörsjämförelsesystem i denna version.
