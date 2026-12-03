

### Projektarkiv – markering på fasadbild – 2026-12-03
- Kodgranskningen hittade att klick på en befintlig numrerad markering bubblade upp till fasadbildens klickhanterare och därmed kunde öppna formuläret för en ny markering av misstag.
- Klick på själva markeringen stoppas nu från att bubbla vidare till bilden.
- Ett automatiskt regressionstest har lagts till för att skydda beteendet.
- Ändringen är endast i utvecklingsgrenen. Praktisk kontroll i Preview återstår.
