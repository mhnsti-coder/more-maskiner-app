# Användarmanual – ByggKalk

> Arbetsutkast. Instruktionerna nedan är skrivna utifrån de funktioner och fält som finns i appens nuvarande arbetsgren. Skärmbilder från en aktuell, verifierad version läggs in efter att rätt arbetsgrensversion finns tillgänglig i en testmiljö. Äldre Vercel-preview får inte användas som om den visade den senaste versionen.

## Kom igång

1. Logga in med företagets konto.
2. Välj den beräkning du vill göra på startsidan.
3. Fyll i uppgifterna i indatapanelen.
4. Resultatet uppdateras automatiskt i resultatdelen.
5. Använd **Visa resultat** om du vill hoppa till resultatet.
6. Skriv ett valfritt namn och välj **Spara** om beräkningen ska sparas i företagets kalkylarkiv.
7. Välj **Skriv ut / PDF** om du vill skriva ut eller spara resultatet som PDF.

Du kan börja om med **Rensa fält** eller **Återställ**. Kontrollera alltid mått, dimensioner och materialval innan du använder mängderna.

## Konto, inbjudan och lösenord

### Bjud in en medarbetare
1. Öppna **Admin** och välj **Hantera medlemmar**.
2. Ange medarbetarens namn och e-postadress.
3. Välj behörighet om du är företagsägare. Endast ägaren kan bjuda in en administratör.
4. Välj **Bjud in**. En ny användare får ett e-postmeddelande med en inbjudningslänk.
5. Medarbetaren öppnar länken och väljer sitt eget lösenord i ByggKalk. Lösenordet ska vara minst 8 tecken och anges två gånger.

Om e-postadressen redan har ett ByggKalk-konto läggs det befintliga kontot till i företaget. Personen använder sitt vanliga lösenord.

### Glömt eller byt lösenord
- På inloggningssidan anger användaren sin e-postadress och väljer **Glömt lösenord? Skicka återställningslänk**. Följ länken i e-postmeddelandet och välj ett nytt lösenord.
- En inloggad användare väljer **Byt lösenord** i appens övre meny. Ange det nya lösenordet två gånger och välj **Spara nytt lösenord**.
- Varje användare hanterar sitt eget lösenord. Administratören kan inte se eller välja en medarbetares lösenord.

## 1. Materialåtgång

1. Välj en **Materialgrupp**.
2. Välj **Dimension / material**.
3. Ange ytan i m².
4. Ange spill i procent om du vill ha ett separat inköpsförslag med spill.
5. För virkesgrupperna ohyvlat, hyvlat, spontat, panel och reglar c/c väljer du även längd per bräda eller regel.

Resultatet visar olika uppgifter beroende på materialtyp. Där det är tillämpligt visas Excelresultatet separat från inköpsförslaget. Exempelvis kan resultatet visa löpmeter, antal längder, skivor, stycken, vikt, block eller tillhörande materialmängd.

**Viktigt:** Spillpåslaget ska inte ändra det redovisade Excelvärdet. Inköpsförslaget är ett separat beräknat värde.

## 2. Virkesåtgång

1. Välj virkesgrupp, till exempel **Reglar c/c**, spontat virke eller panel.
2. Fyll i längd och höjd för den första väggen eller ytan.
3. Välj centrumavstånd för reglar eller täckande bredd/dimension för övriga virkesgrupper.
4. Markera **Gavelspets** när ytan är en gavel som ska räknas som halv väggyta.
5. Välj **Lägg till vägg eller gavel** om fler ytor ska ingå.
6. Välj virkeslängd och ange önskat påslag.

För reglar visas stående regelpositioner separat från löpmeterberäkningen. Antalet regelpositioner längs väggen räknar med start- och ändregel. Det är inte en komplett stomlista.

För varje vägg kan du välja om den ska ha **syll**, **hammarband** och/eller **bärlina**. Syll är förvalt, medan hammarband och bärlina väljs separat per vägg. Kalkylatorn räknar löpmeter utifrån den aktuella väggens längd och summerar varje material separat. Resultatet visar även inköpslängder, spill och antal längder enligt valt standardmått. Du kan alltså välja hammarband och bärlina på exempelvis långsidorna men inte på kortsidorna.

**Kompletterande virke** finns kvar för material som inte täcks av dessa val. Det redovisas separat.

## 3. Takberäkning

1. Välj takpannetyp.
2. Välj om du anger takmåtten eller redan känner den totala takytan.
3. Om du anger mått fyller du i nocklängd och måttet från takfot till nock.
4. Om du anger känd takyta fyller du i ytan och kan även ange nocklängd för nockpannorna.
5. Välj längd för ströläkt, bärläkt, lös råspont och råspontlucka.

Resultatet visar takarea, antal takpannor, pallmängd enligt Excel, hela pallar som inköpsförslag när det är tillämpligt, nockpannor samt mängder för läkt och råspont.

## 4. Trall

1. Välj tralldimension.
2. Ange långsida och kortsida i meter.
3. Ange area endast om du vill använda en separat area för skruvberäkningen. Om fältet lämnas tomt räknas arean från måtten.

Trallbrädorna räknas **kant i kant utan mellanrum**. Bjälkarnas centrumavstånd och skruvåtgång hämtas automatiskt från vald dimension.

Resultatet visar fem alternativa brädlängder var för sig. Alternativen ska jämföras – de ska inte summeras. Resultatet visar också bjälkantal och skruvåtgång.

Om angiven area skiljer sig från långsida × kortsida visas en varning. Då används måtten för brädberäkningen och den angivna arean för skruvberäkningen.

## 5. Smyg och foder

1. Lägg in en rad för varje fönster- eller dörrtyp/mått.
2. Välj om raden gäller fönstersmyg och foder eller dörrsmyg och foder.
3. Ange bredd och höjd i decimeter.
4. Ange antal.
5. Välj foderbredd, 95 eller 120 mm.
6. Lägg till fler rader vid behov. Högst 25 rader kan användas.

Resultatet redovisar smyg, foder enligt Excel och ett separat alternativ där foderpåslaget räknas per fönster eller dörr.

**Viktigt:** Excelunderlaget lägger till foderpåslaget en gång per ifylld rad. Inköpsalternativet multiplicerar i stället tillägget med antalet enheter. Kontrollera vilket av resultaten som motsvarar ditt behov.

## 6. Fönster och dörrar – visuell dokumentation

Den här funktionen är fristående från smyg- och foderberäkningen. Den används för att dokumentera fasader med bilder, markeringar och modulmått.

1. Välj **Ny dokumentation**.
2. Ange valfritt **Namn på hus / kund**.
3. Lägg till en bild för varje fasad: framsida, baksida, gavel 1 och gavel 2. Du kan ta ett foto direkt eller välja en bild från enheten.
4. Tryck på bilden där ett fönster eller en dörr sitter. En ny markering skapas.
5. I rutan som öppnas väljer du **Fönster** eller **Dörr**, fyller i modulbredd och modulhöjd i dm och lägger vid behov till en anteckning.
6. Välj **Spara markering**. Upprepa för övriga öppningar.
7. Välj **Spara dokumentation** för att spara arbetet i enhetens lokala arkiv.
8. Välj **Spara PDF** för att skapa en PDF med fasadbilder, markeringar och sammanställning.

Du kan öppna en tidigare dokumentation från listan **Sparad dokumentation**. Där kan du också ta bort en sparad dokumentation från enheten.

Dokumentationen sparas lokalt på den enhet där den skapas. Den synkas inte automatiskt till företagets molnarkiv.

## Sparade beräkningar och projektarkiv

- **Spara** lagrar en kalkyl i företagets gemensamma kalkylarkiv.
- **Sparade beräkningar** visar kalkyler som sparats i företaget.
- **Projektarkiv** används för att samla projektinformation och tillhörande underlag.
- Fönster- och dörrdokumentationen har ett separat lokalt bildarkiv på enheten.

## Att tänka på

- Kontrollera alltid att mått anges i rätt enhet: meter, decimeter, millimeter eller kvadratmeter enligt fältets märkning.
- Excelresultat och inköpsförslag är två olika saker och ska inte blandas ihop.
- ByggKalk räknar materialåtgång utifrån inmatade uppgifter och val. Resultatet är inte en fullständig konstruktionshandling eller en automatisk stomlista.
- Kompletterande material som inte ingår i källformeln måste läggas till separat där funktionen erbjuder det.

## Skärmbilder som ska kompletteras

Skärmbilder ska tas från den aktuella arbetsgrensversionen efter att den har byggts och öppnats i en testmiljö. Äldre eller inaktuella förhandsvisningar ska inte användas.

- Startsidan med kalkylfunktionerna
- Materialåtgång: indata och resultat
- Virkesåtgång: flera väggar samt kompletterande virke
- Takberäkning: indata och resultat
- Trall: dimensionsval och de fem brädlängdsalternativen
- Smyg och foder: flera rader och resultatskillnaden
- Fönster och dörrar: fasadbild med markeringar samt PDF-sammanställning
- Spara och hitta en sparad beräkning

## 7. Staket & panel

Öppna **Staket & panel** från startsidan eller sidomenyn. Välj sedan **Staket** eller **Panel med lockläkt**.

### Staket
1. Ange staketets totala längd och höjd.
2. Ange brädans bredd och önskat fritt mellanrum i millimeter.
3. Ange inköpslängden på brädorna och önskat spill i procent.
4. Resultatet visar antal stående brädor, beräknad täckbredd, teoretisk löpmeter, spill och ett separat inköpsförslag.

### Panel med lockläkt
1. Ange väggens längd och höjd.
2. Ange panelbrädans bredd och fritt mellanrum.
3. Ange lockläktens bredd.
4. Ange inköpslängd separat för panelbrädor och lockläkt samt önskat spill.
5. Resultatet visar panelbrädor och lockläkt separat. En lockläkt räknas för varje skarv mellan två panelbrädor.

**Avgränsningar:** Beräkningen gäller stående material. Kantavslut, hörn, underkonstruktion och infästning ingår inte. Inköpsförslaget bygger på total löpmeter delat med vald inköpslängd och är inte en kapoptimerad kaplista. Dessa beräkningsregler är nya appregler och inte hämtade från originalarbetsboken. Användaren har redan testat Staket & panel; funktionen ska ändå ingå i den samlade Preview-kontrollen efter senare kodändringar.
