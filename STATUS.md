

### Regressionstest – rättad regex och CI-omkörning – 2026-12-03
- CI #482 för fasad-ID-testet stoppades av en felaktigt dubbeleskapad parentes i testets regex. 71 övriga tester passerade; testfilen kunde inte laddas och byggsteget kördes därför inte.
- Regexen är nu korrigerad i src/projectStore.test.mjs så att den matchar funktionsanropet och returvärdet korrekt.
- Ny CI startas automatiskt för korrigeringen. Resultat inväntas.
- Fortsatt granskning av Interninfo-migrationen visar att inlägg avsiktligt saknar UPDATE-grant och UPDATE-policy (redigering är alltså inte tillåten via den här migreringen). Bilageåtkomst är företagsavgränsad; Storage-läsning kräver aktivt medlemskap och uppladdning/ändring/borttagning kräver företagsadministratör.
- Ingen live-migration, produktionsändring eller merge har gjorts.
