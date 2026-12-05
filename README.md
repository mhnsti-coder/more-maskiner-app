# ByggKalk

ByggKalk är ett digitalt arbetsverktyg för mindre byggföretag. Appen använder företagets gemensamma Supabase-arbetsyta för projekt, fasaddokumentation och sparade materialberäkningar.

## Kalkylfunktioner

1. Materialåtgång – virke, dimensioner, skivmaterial, skruv, puts och byggmaterial.
2. Virkesåtgång – väggar, gavlar, reglar, panel och spont. För reglar kan syll, hammarband och bärlina väljas per vägg med automatiskt beräknad löpmeter.
3. Takberäkning – takpannor, nock, läkt och råspont.
4. Trall – brädor, bjälkar och skruv.
5. Smyg och foder – beräkning av materialåtgång för fönster och dörrar, med foderdimension per rad.
6. Fönster och dörrar – visuell fasaddokumentation med foton, markeringar och modulmått.
7. Staket & panel – beräkning av stående staketbrädor samt stående panel med lockläkt, valda dimensioner och mellanrum.

## Staket och panel med lockläkt

Beräkningarna är nya appregler och ingår inte i originalarbetsboken. Staketet räknas som stående brädor över vald längd. Panel med lockläkt räknas som stående panelbrädor med en lockläkt per skarv. Dimensioner, mellanrum, inköpslängder och spill anges av användaren. Resultatet visar teoretisk löpmeter, spill och separat inköpsförslag. Funktionen har redan testats av användaren. Den ska ändå ingå i den samlade Preview-kontrollen efter senare kodändringar.

## Beräkningsprinciper

- Originalarbetsboken är facit för de beräkningar som har förts över.
- Excelresultat och separat inköpsförslag ska hållas isär.
- Spill och inköpsavrundning får inte ändra det redovisade Excelresultatet.
- Beräkningarna ska följa användarens valda utförande och inmatade förutsättningar.
- ByggKalk ska redovisa materialåtgång, inte föreskriva byggmetod.

## Avgränsning

Kubikberäkning, procentberäkning och leverantörsjämförelse ingår inte i ByggKalks produktomfattning. Äldre kod från prototypen kan finnas kvar i repot, men dessa funktioner ska inte presenteras som aktiva produktfunktioner.

## Dokumentation

- [Användarmanual](ANVANDARMANUAL.md)
- [STATUS.md](STATUS.md) – verifieringsläge, begränsningar och återstående arbete.
- [Testplan för Vercel](TESTPLAN-VERCEL.md) – manuell checklista inför test i previewmiljö.

PWA-ikoner och manifest finns i Vites public-katalog. iOS-hemskärmsappens zoom-/scrollbeteende ska betraktas som öppet tills det har verifierats på en fysisk iPhone.


## Utvecklings- och testläge

- Aktuell arbetsgren och versionsstatus finns i [STATUS.md](STATUS.md).
- Den samlade manuella kontrollen finns i [TESTPLAN-VERCEL.md](TESTPLAN-VERCEL.md). Kalkylfall som redan har godkänts av användaren ska inte upprepas utan konkret anledning.
- GitHub Actions CI och Vercel Preview är separata verifieringssteg. Preview kan vara fördröjd av Vercels Hobby-kvot; se STATUS.md för aktuell driftstatus.
- Ingen produktionspublicering ingår i denna utvecklingsgren.
