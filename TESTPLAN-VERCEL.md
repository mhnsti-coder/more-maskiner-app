# Testplan – ByggKalk på Vercel

Det här är checklistan för den första manuella genomgången av den aktuella arbetsgrensversionen när den finns i en Vercel-preview. Testa först i preview med testföretag och testkonton. Ingen produktionspublicering ingår.

## 1. Rätt version och grundfunktion
- [ ] Kontrollera att previewn visar aktuell arbetsgrensversion/commit – inte en äldre preview.
- [ ] Öppna appen på desktop och iPhone.
- [ ] Kontrollera startsida, navigering, sidomeny och att kubik, procent och leverantörsjämförelse inte visas som aktiva verktyg.
- [ ] Kontrollera att inga fel visas i appen när den startar.

## 2. Inloggning och företag
- [ ] Logga in med ett testkonto och öppna rätt företag.
- [ ] Skapa ett separat testföretag med ett andra testkonto.
- [ ] Kontrollera medlemsrollerna owner, admin och member.
- [ ] Kontrollera att medlem kan se avsett företagsinnehåll men inte hantera roller om rollen saknar behörighet.
- [ ] Kontrollera att företag A inte kan läsa, ändra eller ta bort företag B:s projekt, bilder eller sparade beräkningar.
- [ ] Testa utloggning och ny inloggning.

## 3. Materialregler från Supabase
- [ ] Kontrollera att gränssnittet visar att 60 aktiva materialregler har laddats.
- [ ] Kontrollera materialgrupperna ohyvlat, hyvlat, spontat, panel, reglar c/c, golvskruv och skruv.
- [ ] Kontrollera trallens tre dimensioner och att c/c samt skruvåtgång följer vald dimension.
- [ ] Kontrollera att materialgrupper som saknas i databasen fortfarande finns kvar från arbetsbokens tabeller, bland annat massivt trägolv, skivmaterial, puts och block.
- [ ] Jämför representativa värden mot originalarbetsboken.
- [ ] Kontrollera reservvägen om databasläsningen misslyckas: tydligt felmeddelande och arbetsbokens tabeller används, utan att appen påstår att databasregler har laddats.

## 4. Beräkningar – jämför med original-Excel
- [ ] Materialåtgång: minst ett fall för ohyvlat, hyvlat, panel, skivmaterial och skruv.
- [ ] Virkesåtgång: en rak vägg, flera väggar, en gavelspets och c/c-val.
- [ ] Reglar: kontrollera separat antal stående regelpositioner, löpmeter, spill och kompletterande virke.
- [ ] Tak: kontrollera takpannor, nock, läkt och råspont för minst en taktyp.
- [ ] Trall: kontrollera kant-i-kant utan springa, alla fem brädlängdsalternativ, bjälkar och skruv. Kontrollera även varningen när angiven area skiljer sig från måtten.
- [ ] Smyg och foder: testa fönster, dörr, flera rader och skillnaden mellan Excelresultat och inköpsalternativ.
- [ ] Kontrollera tomma fält, nollvärden, decimaler med komma, orimliga mått och avrundning.
- [ ] Kontrollera att inköpsförslag/spill inte ändrar Excelresultatet.

## 5. Projektarkiv och bilder
- [ ] Skapa projekt med namn, kund, adress och anteckning.
- [ ] Ladda upp fasadbild från kamera och från bildbibliotek.
- [ ] Kontrollera att bilden visas via signerad URL efter omladdning och när projektet öppnas igen.
- [ ] Skapa fönster- och dörrmarkeringar med modulmått i mm.
- [ ] Kontrollera markeringarnas position, numrering, anteckningar och sammanställning.
- [ ] Testa bildformat JPEG, PNG och WebP. Testa HEIC separat på iPhone.
- [ ] Ta bort en markering, en fasadbild och ett testprojekt; kontrollera både databaspost och lagrad fil.
- [ ] Kontrollera utskrift/PDF från desktop och iPhone.

## 6. Lokal dokumentation – övergången
- [ ] Bekräfta att den nuvarande Fönster & dörrar-vyn fortfarande sparar lokalt i IndexedDB och inte automatiskt i molnet.
- [ ] Kontrollera att befintlig lokal dokumentation kan öppnas och exporteras till PDF.
- [ ] Radera eller koppla inte bort det lokala arkivet innan en verifierad export-/migreringsväg finns.
- [ ] Testa det gemensamma projektflödet separat. Det är den beslutade långsiktiga lösningen, men ska inte beskrivas som integrerat förrän det faktiskt är genomfört.

## 7. Sparade beräkningar och utskrift
- [ ] Spara en beräkning med ett tydligt namn.
- [ ] Öppna den från Sparade beräkningar.
- [ ] Kontrollera att rätt indata och resultat visas.
- [ ] Skriv ut/spara PDF på desktop och iPhone.

## 8. iPhone/PWA
- [ ] Lägg till appen på hemskärmen och starta i fristående läge.
- [ ] Kontrollera zoom, scrollning, tangentbord och att knappar inte hamnar bakom skärmens nederkant.
- [ ] Använd `?bkdiag=1` vid behov för lokal viewportdiagnostik.
- [ ] Kontrollera att fototagning, bildval, markeringar och PDF fungerar på fysisk iPhone.

## 9. Godkännandekriterier
- Inga företagsdata kan läsas mellan testföretag.
- Alla kritiska beräkningsfall stämmer med originalarbetsboken eller har dokumenterad och godkänd avvikelse.
- Databasregler visas som laddade endast när läsningen lyckats.
- Bilduppladdning, visning och borttagning fungerar utan kvarlämnade filer.
- Inga blockerande fel i desktop eller iPhone.
- Kända begränsningar och kvarvarande fel dokumenteras innan beslut om nästa steg.

**Viktigt:** Godkänd CI och lyckad Vercel-build är inte samma sak som godkänt manuellt test eller klar för produktionsdrift.

## 10. Nya beräkningar – staket och panel med lockläkt

Dessa funktioner är beslutade men ännu inte implementerade. Lägg till testerna nedan när utvecklingen är klar; markera dem inte som godkända innan manuella och automatiska kontroller har genomförts.

### Staket
- [ ] Ange staketets totala längd och höjd.
- [ ] Ange ribb-/bräddimension och önskat fritt mellanrum.
- [ ] Kontrollera antal ribbor, kantavslut och faktisk täckning.
- [ ] Kontrollera löpmeter, spill och inköpsavrundning separat.
- [ ] Testa flera dimensioner, mellanrum, korta sträckor och gränsfall.
- [ ] Jämför mot oberoende handräknade exempel.

### Husvägg med panel och lockläkt
- [ ] Ange vägglängd och vägghöjd samt panelbrädornas dimension och mellanrum.
- [ ] Ange lockläktens dimension och kontrollera att panelbrädor och lockläkt redovisas separat.
- [ ] Kontrollera antal och löpmeter för respektive material samt avslut vid väggkanter.
- [ ] Testa olika panelbredder, lockläktsbredder och mellanrum.
- [ ] Kontrollera spill och inköpsförslag separat från grundåtgången.
- [ ] Jämför mot oberoende handräknade exempel.

För båda funktionerna ska användarens val styra beräkningen. Ingen dold standard för mellanrum eller dimension får användas utan att den visas och kan ändras.

## 8. Staket & panel – nya beräkningar
- [ ] Öppna Staket & panel från startsidan och sidomenyn.
- [ ] Växla mellan Staket och Panel med lockläkt.
- [ ] Staket: kontrollera inmatning av längd, höjd, brädbredd, mellanrum, inköpslängd och spill.
- [ ] Staket: kontrollera kontrollfallet 10 m längd, 1,8 m höjd, 95 mm bräda, 20 mm mellanrum, 4,8 m inköpslängd och 10 % spill: 88 brädor, 158,4 lpm före spill, 15,84 lpm spill och 37 inköpslängder enligt appens löpmeterregel.
- [ ] Panel: kontrollera att panelbrädor och lockläkt redovisas separat.
- [ ] Panel: kontrollera kontrollfallet 8 m vägg, 2,4 m höjd, 95 mm panel, 25 mm mellanrum, 45 mm lockläkt och 5 % spill: 67 panelbrädor, 66 lockläkter, 160,8 lpm panel och 158,4 lpm lockläkt före spill.
- [ ] Kontrollera att noll/negativa mått, negativt mellanrum och spill över 100 % ger begripligt felmeddelande.
- [ ] Kontrollera att användaren förstår att kantavslut, infästning och kapoptimering inte ingår.
