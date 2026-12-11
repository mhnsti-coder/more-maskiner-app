# Tidsuppskattning – beslutad omfattning och beräkningsram

Uppdaterad: 11 december 2026

## Status
Användaren har godkänt att arbetet med den nya boxen Tidsuppskattning går vidare enligt denna avgränsning. Den första implementationen är nu inlagd i utvecklingsgrenen. Ingen ny databasstruktur eller Supabase-migration har skapats; befintlig sparad-beräkningstabell återanvänds.

## Absolut omfattning
- Skapa endast en ny, fristående ByggKalk-box med namnet **Tidsuppskattning**.
- Ändra inte befintliga beräkningsboxars funktion, utseende eller arbetsflöden.
- Gör inga sidoförbättringar, ingen generell redesign och inga ändringar i andra funktioner.
- Återanvänd befintliga gemensamma projekt- och PDF-funktioner där det behövs, men ändra inte deras befintliga beteende för andra boxar.
- Endast repo `mhnsti-coder/more-maskiner-app`, branch `byggkalk-boxar-och-fristaende-fonster-dorrar`.
- Ingen ändring i `main`, ingen merge, ingen Production-publicering och inget arbete på ByggKalk.se.

## Överenskommet snickarflöde
1. Snickaren öppnar den nya boxen **Tidsuppskattning**.
2. Väljer arbetskategori/arbetsart från menyn.
3. Väljer ett relevant arbetsmoment.
4. Appen visar momentets korrekta mängdenhet och snickaren anger mängden, exempelvis m², löpmeter, styck eller kg enligt källan.
5. Appen räknar referenstiden enligt rätt mätregel och källvillkor.
6. Appen ställer bara de korta följdfrågor som behövs för det valda momentet, exempelvis ombyggnad, höjd, metod eller annan uttrycklig förutsättning.
7. Snickaren kan lägga till fler arbetsmoment från samma eller andra arbetskategorier i samma tidsuppskattning.
8. Tidsuppskattningen kan sparas i ett befintligt projekt eller i ett nytt projekt, med samma grundläggande projektflöde som övriga boxar.
9. Sparad tidsuppskattning kan öppnas och redigeras. Redigera ska öppna den nya Tidsuppskattning-boxen med alla tidigare rader, mängder och tider ifyllda. Spara igen ska uppdatera samma sparade beräkning, inte skapa en oavsiktlig kopia.
10. Flera arbetsmoment och arbetskategorier ska kunna ingå i samma tidsuppskattning.

## Två separata tidsfält – fast beslut
Varje arbetsrad ska visa två separata rutor:

- **Referenstid**: räknas fram från källans referenstid, mängd och tillämpliga regler. Fältet är låst och får inte redigeras av snickaren.
- **Egen uppskattad tid**: ett separat, redigerbart fält där snickaren själv skriver sin bedömning.

Viktiga krav:
- Fälten är oberoende av varandra.
- Egen uppskattad tid ska inte automatiskt fyllas med eller kopieras från referenstiden.
- Ändring av egen tid påverkar inte referenstiden.
- Båda värdena ska sparas och återställas när projektet öppnas för redigering.
- Visa separat total referenstid och total egen uppskattad tid.
- Saknas referenstid ska referensfältet tydligt visa detta; egen tid kan fortfarande anges.

## Eget arbetsmoment
Snickaren ska kunna lägga till en egen arbetsrad när ett arbete saknas i listan:
- Egen beskrivning av arbetet.
- Egen uppskattad tid.
- Mängd och enhet kan anges när det är relevant.
- Ingen referenstid får hittas på eller beräknas för en egen rad.
- Raden räknas endast in i total egen uppskattad tid.

## De tio identifierade ej tidsatta fallen
När källan uttryckligen saknar referenstid ska appen visa **"Referenstid saknas i underlaget"**. Snickaren anger sin egen tid. Ingen automatisk referenstid eller schablon får skapas. Dessa tio poster finns i arbetsbokens blad `Ej tidsatta`:
- Arbetsart 10: rivning av betongkonstruktioner.
- Arbetsart 15: mönsterformsättning.
- Arbetsart 17: uppställning av armeringsstation.
- Arbetsart 18: gjutning som kräver åtgärd på grund av stighöjd.
- Arbetsart 20: tillverkning av betong.
- Arbetsart 21: tegel vars hårdhet begränsar antalet möjliga skift.
- Arbetsart 24: panel av cederträ.
- Arbetsart 24: håltagning utanför angivna mått.
- Arbetsart 42: bilning.
- Arbetsart 36: exceptionell ställningsförankring.

Arbetsart 42 punkterna 303–306 är inte ej tidsatta. De är särskilda formel-/andelstidsberäkningar där fullpris/tid anges i kommentar. De får inte felklassas som saknade tider.

## PDF – fast layoutkrav
PDF:en ska vara tydlig, snygg och följa ByggKalks befintliga PDF-formspråk:
- Företagets logotyp uppe till höger i sidhuvudet.
- ByggKalks logotyp nere till vänster i sidfoten.
- Projektnamn och relevanta projektuppgifter.
- Samtliga arbetsmoment, kategori, mängd och enhet.
- Två separata tidskolumner: referenstid och egen uppskattad tid.
- Tillägg och relevanta förutsättningar ska redovisas tydligt.
- Separat total referenstid och total egen uppskattad tid.
- Källhänvisningar till Ny- och Ombyggnadslistan 2023, Version 2.
- Eget arbetsmoment och ej tidsatta moment ska tydligt markeras som utan publicerad referenstid.
- Återanvänd befintligt PDF-utseende och logotypplacering. Ändra inte befintliga PDF:er eller gemensam PDF-layout för andra boxar.

## Källmaterial och omfattning
Primär källa: **Ny- och Ombyggnadslistan 2023, Version 2**, PDF, 224 sidor. PDF-originalet styr vid avvikelse från Excelmallen.

Arbetsbok: **ByggKalk_Tidsuppskattning_Fardigt_underlag_v20.xlsx**.

Arbetsboken innehåller:
- 979 arbetsmomentsposter från 17 arbetsarter.
- 256 dokumenterade punktvillkor.
- 237 bestämmelse-/kommentarrader.
- 10 identifierade fall utan publicerad referenstid.
- Samtliga 979 punktnummer och enheter lokaliserade på angivna PDF-sidor.
- 975 av 979 referenstider matchade direkta tabellvärden. Fyra undantag är arbetsart 42 punkterna 303–306, där PDF-tabellen markerar * och fullpris/tid finns i kommentar.
- Åtta aktivitetstexter med låg automatisk matchning har kontrollerats manuellt. Detta betyder inte att varje aktivitetstext, kommentar och bestämmelse har korrekturlästs manuellt ord för ord.

De 17 arbetsarterna är: 10 Rivning; 15 Formsättning; 17 Armering; 18 Betonggjutning; 20 Montering av element; 21 Murning; 22 Putsning; 23 Stolpverk; 24 Beklädnader; 25 Snickerier; 27 Fuktisolering, vind och diffusionstätning; 28 Värme- och ljudisolering; 30 Plattsättning; 36 Ställningar; 42 Håltagning och efterlagning; 50 Fönsterbyten; 51 Gemensamma arbeten.

## Beräkningsprinciper som måste följas
- Grundtid = källans referenstid multiplicerad med korrekt beräknad mängd enligt arbetsmomentets mätregel.
- Enheter, netto-/bruttomått, öppningsregler, minimimått och särskilda mätregler är arbetsartsspecifika. Anta inte en generell mätregel för alla rader.
- Ombyggnadstillägg 9 % gäller endast berörda timmar och har uttryckliga undantag: arbetsart 10, 42, 50 samt arbetsart 51 punkt 101.
- Arbetsart 51 punkt 101 är ett särskilt 6 %-påslag på en definierad beräkningsbas. Det är inte en vanlig fristående arbetsrad och får inte skapa cirkulär beräkning.
- Höjdtillägg har särskilda gränser, startnivåer, mätregler och arbetsartsspecifika undantag. Det kräver korrekta indata.
- Arbetsart 18 betonggjutning har metodberoende faktorer. Faktorn ska endast appliceras på de moment och mängder som källan anger.
- Reduktioner för färdigkapade delar gäller endast uttryckligen angivna arbetsarter/punkter och när samtliga källvillkor är uppfyllda.
- Kombinationsförbud och moment som redan ingår i andra tider måste följas så att arbete inte dubbelräknas.
- Arbetsart 42 punkterna 301–306 ska följa sina särskilda fullpris-/andelstidsformler och undantag.
- Arbetsart 36:s lift-/ställningspassager kräver faktiska förutsättningar, antal och maxgränser. Inga schablonpassager.
- Objektstillägg och vintertillägg kräver relevanta projektspecifika uppgifter och överenskommelse. Lägg inte på schablonvärden automatiskt.

## Tolkningsfrågor som inte får gissas
- Arbetsart 30: källan anger 2,5 % reduktion vid fler än 50 badrum/toaletter och 5 % vid fler än 100. Om nivåerna är kumulativa eller om 5 % ersätter 2,5 % är inte fastställt i arbetsboken. Automatisera inte denna reduktion förrän tolkningen är verifierad. Om den inte kan verifieras ska appen tydligt avstå från automatisk reduktion och inte hitta på en tolkning.
- Objekt-/vintertillägg: använd endast när tillämpliga förutsättningar och överenskommelse är kända. Inga automatiska standardvärden.
- Ställningspassager: fråga efter de faktiska förhållandena; lägg inte in standardantal.
- Om en bestämmelse eller kommentar inte är tillräckligt verifierad mot PDF-originalet ska den inte implementeras som automatisk regel förrän den kontrollerats.

## Krav på enkelhet
- Visa bara de indata och följdfrågor som behövs för det valda arbetsmomentet.
- Följdfrågor ska vara korta och begripliga.
- Appen ska hantera källans mätregler, procentsatser, tillägg, avdrag, metodfaktorer och kombinationsregler i bakgrunden.
- Snickaren ska inte behöva läsa eller tolka den tekniska källan.
- Om källan inte ger stöd för en automatisk beräkning ska appen vara tydlig och låta snickaren ange egen uppskattad tid i stället för att gissa.

## Avgränsning för implementation
- Ny box och dess isolerade komponenter/data/tester.
- Endast de minsta nödvändiga anslutningarna till startsidans boxmeny, appens box-routing, befintligt projektsparande/redigering och PDF-export.
- Gemensamma delar får återanvändas men får inte ändra beteende för andra boxar.
- Ingen ny Supabase-tabell/migration om befintlig sparstruktur räcker. Undersök först och välj minsta lösning.
- Lägg till riktade regressionstester för den nya boxen och dess anslutningar. Ändra inte befintliga beräkningsregler eller tester i andra boxar.

## Godkännandekrav före leverans
- All ny funktion finns endast i den avgränsade boxen.
- Alla 979 poster och deras enheter/referenstider är importerade med källreferenser och rätt hantering av formelundantagen.
- Varje automatisk regel är spårbar till PDF-sida och tillämpliga villkor.
- Oklara regler är avstängda/markerade, inte gissade.
- Två separata tidsrutor fungerar oberoende av varandra.
- Egna arbetsmoment och de tio ej tidsatta fallen fungerar utan påhittad referenstid.
- Spara, öppna, redigera och spara igen fungerar utan dubbletter.
- PDF visar båda logotyperna på exakt angivna platser och separata tidskolumner/summor.
- CI och Preview ska verifieras mot aktuell branch-HEAD. Användaren ska få testa först när Preview är READY från rätt commit.
- Ingen ändring i main, ingen merge och ingen Production-publicering.

## Nästa steg
Implementera endast den nya Tidsuppskattning-boxen enligt detta dokument. Om källmaterialet inte styrker en regel tillräckligt ska den inte automatiseras. Efter faktisk utveckling uppdateras STATUS.md och HANDOVER-NEXT-CHAT.md med exakta ändrade filer, commit, testresultat och kvarstående verifiering.


## Placering på appens första sida – fast beslut
- **Tidsuppskattning** ska visas som en egen fristående box direkt under boxen **Projektarkiv** på appens första sida.
- Den ska inte ligga inuti Projektarkiv och inte vara en underfunktion till en annan box.
- Ändra inte ordning, placering, utseende eller beteende för några andra boxar. Lägg endast till den nya boxen på den överenskomna platsen.


## Implementation status – 11 december 2026
- Implementationscommit: `7af2d0d6bc153a2972f38c4f12fce4a7c01dbf81` på `byggkalk-boxar-och-fristaende-fonster-dorrar`.
- Ny fristående box **Tidsuppskattning** ligger direkt under Projektarkiv på startsidan.
- Importerad datakatalog: 979 arbetsmoment från 17 arbetsarter, 256 verifierade punktvillkor, 25 verifierade källregelposter, 19 beräkningsmodellrader och 10 ej tidsatta fall.
- Två oberoende tidsfält per rad: låst referenstid och redigerbar egen uppskattad tid. Egen tid kopieras aldrig automatiskt från referenstiden.
- Implementerade beräkningsregler: grundtid × mängd; ombyggnad +9 % med källans undantag; arbetsart 51 punkt 101 6 % av kvalificerade timmar; höjdtillägg; metodfaktorer för relevanta betongmoment; reduktion för uttryckligen kvalificerade färdigkapade delar; arbetsart 50:s trösklar >600/>1000; arbetsart 36 punkt 110 med faktiska passager; arbetsart 42 punkterna 301–306 inklusive >75 %-hänvisningen för 305/306; minsta 1 m för arbetsart 23:s metermätta poster och minsta 5 m² när takställning markeras.
- De 256 verifierade punktvillkoren kopplas till arbetsmoment och visas när punkt eller punktintervall matchar.
- Eget arbetsmoment och ej tidsatta poster saknar referenstid och påverkar endast egen uppskattad tid.
- Sparande i nytt/befintligt projekt och redigering återanvänder `build_saved_calculations`; redigering uppdaterar samma post. Ingen migration eller ny tabell.
- Egen PDF-export för Tidsuppskattning: företagets logotyp uppe till höger i sidhuvudet, ByggKalk-logotyp nere till vänster i sidfoten, rader, källsidor och separata totalsummor.
- Ändrade/nya appfiler är begränsade till: `src/HomeScreen.jsx`, `src/main.jsx`, `src/ProjectsWorkspace.jsx`, `src/pdfExport.js`, samt nya `src/TimeEstimateCalculator.jsx`, `src/time-estimate.css`, `src/timeEstimateData.js`, `src/timeEstimateEngine.js`, `src/timeEstimateEngine.test.mjs`, `src/timeEstimateApp.test.mjs`.
- GitHub Actions run **#1811**: success. `npm test`: 233 passerade, 0 fel. `npm run build`: success. Deno check för Supabase-funktionerna: success.
- Vercel Preview är **READY** från exakt samma commit: https://more-maskiner-otab991z8-mhnsti-coder.vercel.app. Preview-roten och byggda JS/CSS-filer svarar HTTP 200.
- Användarens manuella genomgång av hela arbetsflödet, projektredigering och PDF återstår. CI och HTTP-kontroll är inte samma sak som manuell funktionell acceptans.

### Medvetna begränsningar som ska vara synliga
- Arbetsart 30:s reduktion vid fler än 50/100 badrum/toaletter är inte automatiserad eftersom kumulativ/ersättande tolkning inte är fastställd.
- Objekt- och vintertillägg har inte schabloniserats eller lagts på automatiskt; de kräver avtalade projektspecifika uppgifter.
- Ställningspassager kräver faktiska indata. Exceptionell ställningsförankring är ej tidsatt.
- Snickaren anger uppmätt mängd enligt källans mätbestämmelser; boxen visar rätt källenhet och relevanta punktvillkor, men gör inte en generell geometrisk mängdavläsning åt användaren.
- Källarbetsbokens egen kontrollnotering gäller fortfarande: punktnummer/enheter och referenstider är avstämda på angiven nivå, men varje aktivitetstext och kommentar är inte manuellt korrekturläst ord för ord. Käll-PDF:en är överordnad vid avvikelse.
- Ingen Production-publicering, ingen ändring i `main`, ingen merge och inget arbete på ByggKalk.se.


## Sökförbättring – 11 december 2026
- Efter användarens Preview-feedback har sökningen ändrats så att en ifylld sökfras söker över samtliga 17 arbetsarter, inte bara den valda kategorin.
- Under sökfältet visas nu en klickbar lista med träffar från alla arbetskategorier, inklusive arbetsart, punkt, enhet, referenstid och PDF-sida. Val av träff byter vald arbetskategori automatiskt.
- När sökfältet är tomt visas exempel på sökord: Staket, Trall, Altan, Räcke, Panel, Golv, Fönster och Dörr.
- Sökordet **staket** hittar arbetsart 23, punkt 410: tillverkning och montering av staket eller plank t.o.m. 2,0 m, 0,64 tim/m², PDF s. 112. Källkommentaren anger att den inte avser bullerplank.
- Sökordet **trall** hittar relevanta källposter. Källan säger uttryckligen att synliga trallgolv mäts i arbetsart 23 punkt 401–403; de tre posterna heter i listan ”Övrigt konstruktionsvirke” och har enheten meter. Sökningen visar dem som källhänvisade träffar, utan att döpa om källmomenten.
- **Altan/terrass** finns inte som separat namngivet arbetsmoment i källförteckningen. Sökningen ger därför ingen påhittad direkt match; användaren får besked om att välja trallrelaterad källpost eller lägga till altanen som eget arbetsmoment.
- Rättningen är begränsad till `src/TimeEstimateCalculator.jsx`, `src/time-estimate.css` och söktest i `src/timeEstimateApp.test.mjs`.
- Rättningscommit: `69474e5cf812ef6315ba651606b0908561fd3a47`.
- GitHub Actions run **#1815**: success; npm test, Vite build och Deno check godkända.
- Vercel Preview READY från exakt samma commit: https://more-maskiner-knglinkdj-mhnsti-coder.vercel.app. HTML och nya JS/CSS svarar HTTP 200; JS-bundle innehåller den globala sökningen.


## UX-justering – sök först, ingen arbetskategori – 11 december 2026
- Efter användarens mobiltest togs den synliga väljaren **Arbetskategori** bort helt ur Tidsuppskattningens första steg. Den interna arbetsartsindelningen ska inte belasta snickarens arbetsflöde.
- Sökfältet ligger nu överst och har etiketten **Vad ska du bygga?** med exempel i platshållaren (staket, altan, trall, innervägg).
- Sökning sker globalt över alla arbetsarter. Sökförslag visas när fältet är tomt. När användaren skriver visas sökresultat och användaren väljer direkt det arbetsmoment som ska läggas till.
- Arbetsart, punkt, källhänvisning och referenstid visas först som information för det valda arbetsmomentet – inte som ett val som snickaren måste göra.
- Ändringen är begränsad till `src/TimeEstimateCalculator.jsx` och uppdaterat test i `src/timeEstimateApp.test.mjs`. Ingen annan appfunktion eller annan box ändrad.
- Commit: `2af09dd554f5b5b521b7a45f600779efc60ce2c6`.
- GitHub Actions run **#1819**: success; npm test, Vite build och Deno check godkända.
- Vercel Preview READY från samma commit: https://more-maskiner-gfb2mtklt-mhnsti-coder.vercel.app. HTML och JS svarar HTTP 200; kontrollerat att nya söketiketten finns och att den synliga arbetskategoriväljaren saknas.


## Felrättning – svart skärm vid öppning av Tidsuppskattning – 11 december 2026
- Orsak hittad i `src/TimeEstimateCalculator.jsx`: den synliga arbetskategoriväljaren togs bort, men den tomma sökningens kodväg refererade fortfarande till det borttagna tillståndet `categoryItems`. När komponenten renderades uppstod ett JavaScript ReferenceError och appen visade svart skärm.
- Rättat genom att den tomma sökningen returnerar en tom resultatlista i stället för att läsa den borttagna kategorilistan. Global sökning fungerar oförändrat när användaren skriver.
- Regressionstest tillagt som säkerställer att komponenten inte längre refererar till `categoryItems` och att tom sökning returnerar en tom lista.
- Kodcommit: `e257b21cc26327b5f484956646a18c52eff3d2eb`.
- GitHub Actions run **#1823**: success; npm test, Vite build och Deno check godkända.
- Vercel Preview från kodcommit READY: https://more-maskiner-n4exy6af0-mhnsti-coder.vercel.app. HTML och JS svarar HTTP 200; levererad JS-bundle innehåller rättningen.
- Ingen ändring utanför Tidsuppskattning. Ingen Production-publicering, ingen main-ändring, ingen merge.


## Sökflöde – välj arbetsmoment efter sökning – 11 december 2026
- Efter användarens återkoppling togs den stora visuella rutan med klickbara sökord bort helt.
- Det finns nu endast ett sökfält med etiketten **Vad ska du bygga?**.
- När sökfältet innehåller en sökfras visas en separat väljare **Välj arbetsmoment** under sökfältet. Väljaren innehåller endast de arbetsmoment som matchar sökningen, med källans arbetsmomentnamn, arbetsart, punkt och referenstid/enhet.
- Snickaren söker exempelvis på **Staket**, väljer sedan ett relevant staketmoment i väljaren och trycker på **Lägg till arbetsmoment**. Sökning och val är därmed två tydliga steg; resultatlistan ersätter inte väljaren.
- Vid noll träffar visas ett kort meddelande i anslutning till väljaren. Ingen falsk eller påhittad källrad skapas.
- Rättningen är begränsad till `src/TimeEstimateCalculator.jsx`, `src/time-estimate.css` och `src/timeEstimateApp.test.mjs`.
- Implementationcommit: `7f796572c8ee570798d070367ff061d4c092b467`; uppdaterat testcommit: `088eb3dcfe94a7c47eeb29f9941521828d9f55fd`.
- GitHub Actions run **#1828**: success; npm test, Vite build och Deno check godkända.
- Vercel Preview READY från exakt testcommit: https://more-maskiner-3i5ut3wf5-mhnsti-coder.vercel.app. HTML/JS/CSS svarar HTTP 200. Levererad JS innehåller sökfältet och arbetsmomentväljaren; den gamla sökordsrutan finns inte i bundle.
- Ingen ändring i andra boxar, gemensamma PDF:er, main eller Production. Ingen ändring på ByggKalk.se.


## Arbetsflöde – direkt mängdinmatning och justerbar referenstid – 11 december 2026
- När snickaren väljer ett arbetsmoment i söklistan läggs det omedelbart till i tidsuppskattningen. Ingen separat knapp ”Lägg till arbetsmoment” behövs.
- Det nya arbetsmomentet visas direkt i listan med mängdfält och rätt enhet enligt källan. Beräkningen uppdateras löpande när mängden ändras.
- Referenstid per enhet är redigerbar för den aktuella raden. Källans ursprungliga värde visas separat och bevaras i katalogen; ändringen gäller bara den aktuella beräkningen.
- Egen uppskattad tid är fortsatt separat och påverkar inte referenstiden.
- Sökfältet är kvar så snickaren kan söka efter nästa moment. Tidigare rader och båda totalsummorna ligger kvar.
- Specialregler och villkorsfrågor för respektive källpunkt finns kvar. Saknade referenstider skapar inte något påhittat värde.
- Ändrade filer: `src/TimeEstimateCalculator.jsx`, `src/timeEstimateEngine.js`, `src/timeEstimateEngine.test.mjs`, `src/timeEstimateApp.test.mjs`, `src/time-estimate.css`.
- Kodcommit: `bf06c68e55c0474c8e329269aac871702e235651`.
- GitHub Actions run **#1832**: success; npm test, Vite build och Deno check godkända.
- Vercel Preview READY från kodcommit: https://more-maskiner-48fyx8zl0-mhnsti-coder.vercel.app. HTML, JS och CSS svarar HTTP 200; bundle innehåller mängdfält, redigerbar referenstid och ny styling.
- Ingen ändring i andra boxar, gemensamma PDF-funktioner, main eller Production. Ingen ändring på ByggKalk.se.


## Samlad arbetsyta och sökknapp – 11 december 2026
- De tidigare separata panelerna för att lägga till arbetsmoment och visa ”Dina arbetsmoment” är nu en enda sammanhängande panel: **Arbetsmoment i tidsuppskattningen**.
- Sökfältet har en tydlig **Sök**-knapp. Enter i sökfältet utför samma sökning. Resultatlistan visas på samma plats ovanför arbetsraderna.
- Val av arbetsmoment lägger till det i arbetslistan i samma panel. Sökfältet och knappen ligger kvar på samma plats; sökfältet töms efter valet så nästa sökning kan göras direkt.
- Arbetsrader, mängdinmatning, justerbar referenstid, egen tid och båda totalsummorna ligger kvar i samma arbetsyta. Sparande i projekt är fortsatt en separat panel under.
- Ändrade filer: `src/TimeEstimateCalculator.jsx`, `src/timeEstimateApp.test.mjs`, `src/time-estimate.css`.
- Kodcommit: `6fa47ba64fa8dc1de5ce7a8959b7e107a5118e8c`; testjustering: `da6c7c88aab2a5609c9fe36ae7cde66945a56f9f`.
- GitHub Actions run **#1838**: success; npm test, Vite build och Deno check godkända.
- Vercel Preview READY från senaste commit: https://more-maskiner-68osze5eg-mhnsti-coder.vercel.app. HTML/JS/CSS verifierade med HTTP 200; bundle innehåller sökknapp och samlad arbetsyta.
- Ingen ändring i andra boxar, gemensamma PDF-funktioner, main eller Production. Ingen ändring på ByggKalk.se.


## Sökordet Altan i Tidsuppskattning – 11 december 2026
- Sökning på **Altan** ger nu även relevanta källposter för trallgolv: arbetsart 23, punkterna 401–403.
- Detta följer källans kommentar till arbetsart 24 punkt 104, som anger att trallgolv mäts i arbetsart 23 punkterna 401–403.
- Källposterna 401–403 har enheten **m (löpmeter)** och avser övrigt konstruktionsvirke i olika tvärsnittsintervall. Ingen separat altan-/tralltid eller m²-enhet har skapats.
- Den befintliga sökningen **Trall** är oförändrad. Endast sökaliaset **Altan** har lagts till.
- Ändrade kodfiler: `src/TimeEstimateCalculator.jsx`, `src/timeEstimateApp.test.mjs`.
- Kodcommit: `dbfe91789fdfaeea15e5ac70a966e34fe6d59647`.
- GitHub Actions run **#1842** körs; Vercel Preview är READY: https://more-maskiner-m688m6y9w-mhnsti-coder.vercel.app.
- Ingen ändring i andra boxar, gemensamma PDF-funktioner, main eller Production. Ingen ändring på ByggKalk.se.


## Flera arbetsmoment från samma sökning – 11 december 2026
- Sökresultaten i Tidsuppskattning visas nu som en lista i stället för en enkelvalsmeny.
- Varje träff har en egen **Lägg till**-knapp. Användaren kan lägga till flera träffar från samma sökning; sökordet och resultatlistan ligger kvar.
- Redan tillagda moment markeras **Tillagd** och kan inte råka läggas till en gång till från samma resultatlista.
- Resultatlistan har begränsad höjd och intern rullning för mobilanvändning.
- Ändrade filer: `src/TimeEstimateCalculator.jsx`, `src/time-estimate.css`, `src/timeEstimateApp.test.mjs`.
- Kodcommit: `6c94ce6515d5a931859b4ee1e62b6b6071dee995`.
- GitHub Actions run **#1846** körs/verifieras separat; Vercel Preview byggs från denna commit.
- Ingen ändring i andra boxar, gemensamma PDF-funktioner, main eller Production. Ingen ändring på ByggKalk.se.


## Slutkontroll – flerval från sökresultat, 11 december 2026
- Slutlig kodcommit efter testkorrigering: `2114fc37d750d6558277720688c217bacc653863`.
- GitHub Actions run **#1851**: success. Samtliga 240 tester passerar, `npm run build` passerar och Deno-kontrollen passerar.
- Vercel har inte skapat en deployment för denna commit. Försök att skapa Preview stoppades av Vercels kvot: `api-deployments-free-per-day`, gränsen är nådd och Vercel anger att ny API-deployment kan göras om 24 timmar. Därför finns ingen verifierad Preview-URL för den slutliga koden ännu. Den tidigare Preview-länken är från en äldre commit och ska inte användas för att testa denna ändring.
- Ingen Production-deployment har gjorts.


## Dölj och visa sökresultat i Tidsuppskattning – 11 december 2026
- Lagt till knappen **Dölj sökresultat** ovanför listan. När den används döljs träffarna så att användaren kan se och arbeta vidare med sin sammanställning.
- Sökfrasen sparas. Knappen **Visa sökresultat för …** öppnar samma träfflista igen utan att användaren behöver söka på nytt.
- Ändrade filer: `src/TimeEstimateCalculator.jsx`, `src/time-estimate.css`, `src/timeEstimateApp.test.mjs`.
- Kodcommit: `2e4906734c9c97e5cff196e1a9f3f79a436a1395`.
- GitHub Actions run #1855 pågår vid dokumentationstillfället. Vercels tidigare kvotbegränsning gäller fortsatt; ingen Production-publicering har gjorts.

- Slutkontroll för commit `2e4906734c9c97e5cff196e1a9f3f79a436a1395`: GitHub Actions run **#1855 godkänd**. Tester, Vite-build och Deno-kontroll passerar.


## Sökfilter för Tidsuppskattning – 11 december 2026
- Global sökning kan nu förfinas med två filtergrupper som hämtas dynamiskt från träffarnas källmetadata: **Arbetstyp** (`workArtName`) och **Delområde** (`chapterName`). Inga manuellt påhittade kategorier eller referenstider läggs till.
- Flera val kan göras inom respektive filtergrupp. Filtergrupperna kombineras så att båda måste stämma; flera val inom samma grupp visar träffar som matchar något av valen.
- Standardläget visar alla sökträffar. Det finns en tydlig **Rensa filter**-åtgärd. Ny sökning återställer tidigare filter.
- Lägg till-knapparna och möjligheten att lägga till flera arbetsmoment från samma sökning är oförändrade. Referenstider, mängder, beräkningsregler och övriga boxar påverkas inte.
- Ändrade filer: `src/TimeEstimateCalculator.jsx`, `src/time-estimate.css`, `src/timeEstimateApp.test.mjs`.
- Endast grenen `byggkalk-boxar-och-fristaende-fonster-dorrar`. Ingen ändring i main och ingen Production-publicering.


## Verifiering av sökfilter – 11 december 2026
- GitHub Actions run **#1869** godkänd på commit `9f6ccd0a7d23e8c6f02c436a27c02ffa0de8d315`: **242/242 tester passerade**, Vite-build passerade och Deno-kontrollen passerade.
- Vercel Preview är **READY** för appkodens commit `6746b7e3dcdd5e3e2693c2a743096e0909c4abf5`: https://more-maskiner-nza7s9k5a-mhnsti-coder.vercel.app
- Efter Preview-committen ändrades endast testfilen och dokumentationsfilerna; själva appkoden i Preview motsvarar därför appkodens aktuella version.
- Preview är för test. Ingen merge, ingen ändring i main och ingen Production-publicering.
- Nästa steg: användaren testar sökningen med exempelvis **bjälklag**, väljer arbetstyp/delområde, provar flera filter och kontrollerar att flera arbetsmoment fortfarande kan läggas till från samma sökning.


## Sökfilter – kompakt flerval (11 december 2026)
- Stora synliga filterchippar ska inte användas. Använd kompakta rullgardinsmenyer med flerval.
- Alternativen ska genereras från aktuella sökträffars källdata, inte från en hårdkodad lista. Nuvarande datakatalog ger två verifierade dimensioner: `workArtName` (Arbetstyp) och `chapterName` (Delområde).
- Användaren kan välja flera alternativ i respektive meny. Filtreringen begränsar endast vad som visas i sökresultatet och tar aldrig bort eller ändrar källposter. Återställ alla filter ska visa samtliga sökträffar igen.
- Menyernas kryssrutor visas först när menyn öppnas; panelen ska vara kompakt på mobil.
- Befintlig mängdinmatning, enhet, referenstidsberäkning, individuell egen uppskattad tid och separata totalsummor ska lämnas oförändrade. Referens- och egen tid är oberoende per arbetsrad.
- Kodcommits för första implementationen: `de2dc20eef50ed27c1cc1d24dcbc24cbfba78985`, `501aa84c14beacf4f7a942d0569fa3a3c8ebf6c0`, `5d909d3b0385c9f2db4314570641da798c8974f8`. CI/Preview-verifiering återstår.


## Verifieringsstatus för filterändringen – 11 december 2026
- Aktuell HEAD vid verifiering: `bb9e87ed3e42ad6b0c69c4391b9b5fc8749638d0`.
- GitHub Actions #1878: npm test, Vite build och Deno check rapporterade success. Sista workflow-städsteget var ännu in progress vid senaste kontroll.
- Vercel Preview för exakt HEAD blockerad av HTTP 402 `api-deployments-free-per-day` (retryAfter 86400). En äldre Preview från kodcommit `501aa84` är READY men är inte från slutlig HEAD och ska inte användas för användartest.
- Nästa steg är Preview från exakt HEAD när kvoten tillåter; ingen Production-publicering.


## Rättat urval i Tidsuppskattning – 11 december 2026
- Den tidigare lösningen med menyerna **Arbetstyp** och **Delområde** är ersatt. De motsvarade inte användarens överenskommelse.
- Nytt flöde: sök exempelvis **Bjälklag** → välj frivilligt material (endast material som kan utläsas ur de aktuella källposternas aktivitetstext/kommentar) → öppna **Arbetsmoment** och markera ett eller flera moment i samma meny → tryck **Klar** för att stänga menyn → tryck **Lägg till valda**.
- Materialnamnen som kan visas är Trä, Betong och Stål, men varje alternativ visas endast om minst en av de aktuella sökträffarna faktiskt innehåller motsvarande materialterm. Inga material eller arbetsmoment läggs till i källkatalogen. Katalogen saknar ett separat materialfält; klassningen görs därför genom träff i källpostens aktivitet, kommentar eller delområdestext och ska inte beskrivas som separat verifierad metadata.
- För sökningen **Bjälklag** innehåller källan 60 träffar och källtexterna innehåller uttryckligen trä, betong och stål. Arbetsmomentmenyn visar de faktiska källposterna med arbetsmoment, arbetsart, punkt och referenstid/enhet.
- När valda moment läggs till visas deras befintliga mängdfält direkt med källans enhet, exempelvis m² eller m (löpmeter). Befintlig beräkningsmotor, referenstid, egen tid, följdfrågor, projektflöde och PDF-flöde har inte avsiktligt ändrats.
- Varje meny har en synlig **Klar**-knapp som stänger den. Valda arbetsmoment läggs till via **Lägg till valda**. Sökningen ligger kvar så att fler moment kan väljas.
- Kodändringar: `src/TimeEstimateCalculator.jsx`, `src/time-estimate.css`, `src/timeEstimateApp.test.mjs`.
- Kodcommits: `63be671fb702a879a0995110b51b3bd853d6b88b`, `76e63a19fc0a4d767e3c2cf0eb7494e88059dd9a`, `51ec31bdf192b5954b05873b46f09fa4a7fe1edb`, `fad277e607c0848cea6cac2d2eba81acaa424eeb`, `b00fb16ffe40ddfa760ee5f36145e517a50cd5e6`.
- Aktuell kod-HEAD vid dokumentation: `12c1fae37d34d6f534e78ea45721c9206c7467d7` på endast grenen `byggkalk-boxar-och-fristaende-fonster-dorrar`.
- GitHub Actions-test/build har ännu inte körts/verifierats för dessa commits. Vercel-status för HEAD rapporterar `failure` med build-rate-limit; ingen Preview från denna HEAD är verifierad. Användaren ska inte testa en äldre Preview som om den innehöll denna ändring.
- Ingen ändring i `main`, ingen merge och ingen Production-publicering.

- Efter dokumentationsuppdateringen gjordes två små avgränsade korrigeringar: materialbyte rensar tidigare markerade arbetsmoment (`a6da9842c71a371cf693e2670523d4cbed74a962`) och **Klar**-knappen hålls synlig i den rullande menyn (`12c1fae37d34d6f534e78ea45721c9206c7467d7`).
