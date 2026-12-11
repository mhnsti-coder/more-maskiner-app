# Tidsuppskattning – produktunderlag och beslutsläge
Uppdaterad: 11 december 2026

## Syfte och status
Tidsuppskattning är en ny, fristående funktion/box i ByggKalk. Den ska ge snickaren en enkel uppskattning av arbetstid utifrån Ny- och Ombyggnadslistan 2023, Version 2.

**Status: underlaget är sammanställt, men funktionen är inte utvecklad.** Ingen appkod, databasstruktur, Supabase-migration eller UI för Tidsuppskattning har skapats. Nästa steg är användarens granskning och beslut om beräkningslogik. Börja inte koda innan uttryckligt godkännande.

## Överenskommen användarupplevelse
- En egen box med namnet **Tidsuppskattning**, fristående från befintliga beräkningsboxar.
- Snickaren väljer först arbetskategori/arbetsart och därefter relevant kapitel/arbetsmoment.
- Snickaren anger mängd. ByggKalk ska i bakgrunden hantera rätt enhet, referenstid, mängdberäkning, tillägg, avdrag, procentsatser, villkor och beroenden enligt källan.
- Snickaren ska inte behöva tolka listans tekniska regler eller själv räkna ut komplicerade tillägg.
- Lägg till flera arbetsmoment, även från olika kapitel/arbetsarter, i samma tidsuppskattning.
- Visa tid per rad och summerad total.
- Kunna spara till befintligt eller nytt projekt, öppna igen, redigera och räkna om.
- PDF-underlag ska visa projektuppgifter, beräkningsrader, total och tydliga källhänvisningar i ByggKalks befintliga PDF-stil och logotyp.
- Ställ bara de följdfrågor som behövs för det valda arbetsmomentet. Håll flödet busenkelt för snickaren.

## Källmaterial och arbetsbok
Primär källa: **Ny- och Ombyggnadslistan 2023, Version 2**, PDF, 224 sidor. Den är styrande källa. En medföljande Excel-mall har använts som stöd, men PDF:en styr vid avvikelse.

Sammanställt arbetsunderlag: **ByggKalk_Tidsuppskattning_Fardigt_underlag_v20.xlsx**. Arbetsboken levererades till användaren i chatten den 11 december 2026. Om den inte finns tillgänglig i nästa chatt ska användaren bifoga/ladda upp den igen; anta inte att en lokal sandbox-länk följer med mellan chattar.

Arbetsboken innehåller bland annat:
- Läs mig
- Snickarflöde
- Verifierade källregler
- Beräkningsmodell
- Verifierade punktvillkor
- Radavstämning
- Bestämmelsekontroll
- Arbetsmoment
- Bestämmelser_kommentarer
- Kontroll
- Regler för beräkning
- Ej tidsatta
- Källkontroll

## Omfattning i arbetsboken
- 979 arbetsmomentsposter från 17 arbetsarter.
- 256 dokumenterade punktvillkor.
- 237 bestämmelse-/kommentarrader.
- 10 identifierade fall utan publicerad referenstid.
- Kontroll av punktnummer, källsidor, enheter och referenstider dokumenterad i arbetsboken.
- 975 av 979 referenstider matchade direkta tabellvärden. Fyra undantag gäller arbetsart 42, punkterna 303–306, där tabellen visar * och fullpris/tid för formelberäkning framgår av kommentaren.
- Alla 979 punktnummer och enheter hittades på angivna PDF-sidor. Åtta aktivitetstexter med låg automatisk matchning kontrollerades manuellt.
- Viktig begränsning: detta innebär inte att varje enskild aktivitetstext, kommentar och bestämmelse har korrekturlästs manuellt ord för ord. Underlaget är sammanställt och avstämt på angivna kontrollnivåer, men ska inte beskrivas som en fullständig juridisk/avtalsmässig tolkning.

## De 17 arbetsarterna
10 Rivning; 15 Formsättning; 17 Armering; 18 Betonggjutning; 20 Montering av element; 21 Murning; 22 Putsning; 23 Stolpverk; 24 Beklädnader; 25 Snickerier; 27 Fuktisolering, vind och diffusionstätning; 28 Värme- och ljudisolering; 30 Plattsättning; 36 Ställningar; 42 Håltagning och efterlagning; 50 Fönsterbyten; 51 Gemensamma arbeten.

## Viktiga beräkningsprinciper
- Grundtid = källans referenstid multiplicerad med korrekt beräknad mängd.
- Mätregler och enheter måste följas; all mätning är inte vanlig nettoarea.
- Renovering har enligt allmän bestämmelse 9 % tillägg, med uttryckliga undantag: arbetsart 10, 42, 50 samt arbetsart 51 punkt 101.
- Tillägg, avdrag och procentsatser får bara användas när källans villkor är uppfyllda. Vissa tillägg får inte kombineras.
- Höjdtillägg har särskilda mätregler och gränser; får inte läggas på automatiskt utan rätt underlag.
- Betonggjutning har metodberoende faktorer.
- Arbetsart 30 har mängdberoende reduktioner för badrum/toaletter; källan avgör inte tydligt om nivåerna ska vara kumulativa eller ersättande. Detta är en öppen tolkningsfråga.
- Arbetsart 36:s passage-/ställningsvillkor behöver verkligt arbetsberedningsunderlag.
- Arbetsart 42 punkterna 301–306 är formel-/andelstidsberäkningar utifrån fullpris, inte poster utan tid.
- Arbetsart 51 punkt 101 är 6 % med en särskild beräkningsbas och ska inte behandlas som en vanlig rad med egen mängd.
- Objektstillägg och vintertillägg kräver projektspecifika uppgifter/överenskommelse; lägg inte in schablonvärden automatiskt.
- En post som saknar referenstid ska visas som saknar referenstid och inte få ett påhittat standardvärde. Den ska hållas utanför automatisk summering om inte användaren har en separat överenskommen manuell tid.

## Öppna beslut före utveckling
1. Bekräfta hur användaren vill att Tidsuppskattning ska presentera val av arbetsart, kapitel och arbetsmoment.
2. Besluta hur de markerade tolkningsfrågorna ska hanteras i appen, utan att förvanska källan.
3. Bestäm vilka projektspecifika uppgifter som ska efterfrågas för tillägg, höjd, metod och mängdberoenden.
4. Bestäm hur poster utan referenstid ska visas och hanteras.
5. Godkänn beräkningslogiken och PDF-innehållet innan implementation.

## Absoluta arbetsregler
- Ingen kodning förrän användaren uttryckligen godkänt underlaget och beräkningsupplägget.
- Hitta aldrig på referenstider, tillägg, avdrag eller källvillkor.
- Skilj alltid på vad som uttryckligen står i PDF-källan, vad som är en produktrekommendation och vad som ännu är en öppen tolkning.
- Gör inte en generell eller förenklad multiplikation om källan kräver särskilda villkor.
- När utveckling väl godkänts: arbeta endast i appens repo `mhnsti-coder/more-maskiner-app`, gren `byggkalk-boxar-och-fristaende-fonster-dorrar`. Ändra inte `main`, gör ingen merge och publicera inte Production utan uttryckligt godkännande.
- Uppdatera alltid `STATUS.md` och `HANDOVER-NEXT-CHAT.md` efter faktiskt utvecklingsarbete.

## Nästa konkreta steg
I nästa chatt: läs `STATUS.md`, `HANDOVER-NEXT-CHAT.md` och denna fil. Be vid behov användaren bifoga Excel-underlaget v20. Gå igenom öppna beslut med användaren och invänta godkännande. Börja inte implementation.
