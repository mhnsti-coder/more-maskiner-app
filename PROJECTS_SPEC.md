# Byggkalk – projektfunktion och molnmodell

## Syfte

Företagets gemensamma projektarkiv för fasaddokumentation, fönster, dörrar och manuella modulmått. Projekt ska kunna öppnas från mobil och dator av behöriga användare i samma företag.

## Arbetsflöde

1. Skapa projekt med namn, kund, adress och anteckningar.
2. Lägg till fasadfoto från kamera eller bildbibliotek.
3. Tryck på fotot för att placera en numrerad markering.
4. Ange om öppningen är fönster eller dörr.
5. Mata in modulbredd och modulhöjd manuellt i millimeter.
6. Spara anteckning och sammanställning.
7. Skriv ut/spara projektunderlag som PDF.

## Databas

- `companies`: företagsyta.
- `company_members`: användare och roller per företag (`owner`, `admin`, `member`).
- `projects`: projekt kopplade till företag.
- `project_photos`: fasadbilder och Storage-sökväg.
- `project_openings`: typ, nummer, mått och position på fotot.
- `build_saved_calculations`: sparade kalkyler kopplade till företag och användare.
- `build_material_rules`: gemensamma materialregler/tabeller.

## Bildlagring

Privat Supabase Storage-bucket `project-photos`. Sökväg: `company_id/project_id/filnamn`. Åtkomst styrs med Storage-policyer och företagsmedlemskap. Appen hämtar tidsbegränsade signerade bildlänkar.

## Säkerhet

RLS är aktiverat på företags-, projekt-, bild-, öppnings- och kalkyltabeller. Företagsmedlemskap kontrolleras via funktioner i det privata schemat. Edge Function `company-invite-member` verifierar inloggad användare och ägar-/administratörsroll innan inbjudan skapas.

## Begränsningar

- Ingen AI-mätning eller automatisk bildtolkning.
- Snickaren mäter och matar in modulmåtten manuellt.
- Projekt och kalkyler kräver internet för synkning och databasåtkomst. Appskalet kan cachas offline.
- PDF-exporten är separat dokumentation, inte en fullständig databassäkerhetskopia.
