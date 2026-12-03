# Byggkalk 0.9.4

Byggkalk är ett digitalt arbetsverktyg för mindre byggföretag. Appen använder företagets gemensamma Supabase-arbetsyta för projekt, fasadbilder och sparade kalkyler.

## Kalkylatorer
1. Materialåtgång
2. Virkesåtgång
3. Takberäkning
4. Trall
5. Smyg och foder
6. Fönster och dörrar
7. Löpmeter till kubik
8. Procent och rabatt
9. Leverantörsjämförelse

## Senaste ändring
PWA-ikoner och manifest finns nu även i Vites public-katalog, vilket gör att filerna faktiskt kopieras till byggresultatet. Apple touch icon är en PNG-rendering av Byggkalk-symbolen. SVG- och PNG-ikonerna använder samma formspråk: svart grund, rött och metalliskt guld, med byggnad, ritning och kalkylator.

iOS-hemskärmsappens zoom-/scrollproblem är fortfarande under utredning och ska inte betraktas som löst förrän det verifierats på en fysisk iPhone.

Se [STATUS.md](STATUS.md) för verifieringsläge, begränsningar och återstående arbete.


### Lokal iOS-diagnostik
Öppna testversionen med `?bkdiag=1` för att visa en lokal panel med scroll- och Visual Viewport-värden. Panelen skickar ingen information externt och kan stängas när mätningen är klar.
