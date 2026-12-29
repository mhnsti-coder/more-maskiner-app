import React, { useState } from 'react';
import { X, ChevronDown, CircleHelp } from 'lucide-react';

const sections = [
  { title: 'Kom igång med beräkningarna', body: ['Välj funktion på startsidan eller i menyn.', 'Fyll i mått och materialval. Resultatet räknas fram automatiskt.', 'Kontrollera alltid mått och enheter innan du använder resultatet.'] },
  { title: 'Materialåtgång', body: ['Välj materialgrupp och därefter dimension eller material.', 'Ange ytan i m² och vid behov längd per bräda eller regel.', 'Spill visas i ett separat inköpsförslag. Grundberäkningen ändras inte av spillpåslaget.'] },
  { title: 'Reglar, stomme och panel', body: ['Välj virkesgrupp och fyll i längd och höjd för varje vägg eller gavel.', 'Välj centrumavstånd eller dimension. Markera Gavelspets när ytan är en gavel.', 'Lägg till fler väggar vid behov. För regelgruppen kan du även välja syll, hammarband och bärlina samt lägga till kompletterande virke.'] },
  { title: 'Takberäkning', body: ['Välj takpannetyp och ange takmåtten eller den totala takytan.', 'Välj vad som ska göras med råsponten: Inget, Endast lös råspont, Endast råspontluckor eller Båda. Ett takbyte innebär inte automatiskt att råsponten behöver bytas.', 'För varje material som ska bytas väljer du om mängden ska anges i procent av takytan eller direkt i m². Det gäller både när du väljer endast ett material och när du väljer Båda.', 'Vid valet Båda gör du valet separat för lös råspont och råspontluckor. Du kan alltså blanda procent och m². En angiven yta i m² får inte överstiga takets totala yta.', 'Välj därefter längder för läkt och de råspontmaterial som ska användas.'] },
  { title: 'Trall', body: ['Välj tralldimension och ange altanens långsida och kortsida i meter.', 'Du kan ange en separat area för skruvberäkningen. Lämnar du fältet tomt används måtten.', 'De fem brädlängderna visas som alternativ – de ska inte summeras.'] },
  { title: 'Smyg och foder', body: ['Lägg till en rad för varje fönster- eller dörrtyp.', 'Välj typ, ange bredd och höjd i dm, antal och foderbredd.', 'Du kan lägga till flera rader och se resultatet samlat.'] },
  { title: 'Fönster och dörrar – dokumentation', body: ['Öppna Fönster & dörrar och starta en ny dokumentation. Lägg till bilder för de fasader du vill dokumentera.', 'Tryck på en fasadbild där ett fönster eller en dörr sitter för att lägga till en numrerad markering.', 'Välj Fönster eller Dörr, ange modulbredd och modulhöjd i mm och lägg vid behov till en anteckning. Spara markeringen.', 'Du kan skapa PDF direkt. När dokumentationen sparas kan du välja att spara den fristående under Sparade beräkningar eller koppla den till ett befintligt projekt. Nya projekt skapas separat via boxen Skapa Projekt på startsidan.', 'Dokumentation som sparas till ett projekt synkas till projektarkivet och kan öppnas där. Fristående dokumentation sparas i Sparade beräkningar. Äldre lokala dokumentationer kan finnas kvar på den enhet där de skapades.'] },
  { title: 'Staket och panel', body: ['Öppna Staket & panel och välj Staket eller Panel med lockläkt.', 'Ange mått, dimensioner och mellanrum enligt fälten.', 'Resultatet visar mängder och ett separat inköpsförslag.'] },
  { title: 'Tidsuppskattning', body: [
    'Öppna Tidsuppskattning och skriv vad du ska bygga eller vilket arbete du vill hitta i sökfältet Vad ska du bygga? Tryck på Sök.',
    'Sökresultaten visar matchande arbetsmoment från underlaget. Du kan välja flera arbetsmoment från listan och lägga till dem i samma tidsuppskattning.',
    'Markera ett eller flera arbetsmoment i listan Arbetsmoment och tryck på Lägg till valda. Du kan söka igen och lägga till fler moment. Du kan också dölja sökresultaten medan du arbetar och visa dem igen.',
    'Om du vill lägga till ett arbete som saknas i sökunderlaget väljer du Eget arbetsmoment. Ange beskrivning, eventuell mängd och enhet samt din egen uppskattade tid.',
    'Ange mängden för varje källbaserat arbetsmoment. Använd enheten som visas på raden; den hämtas från källunderlaget.',
    'Vissa arbetsmoment har särskilda val eller tilläggsfält. För Gjutning grundplatta väljer du Gjutmetod direkt under mängdfältet. Välj det alternativ som motsvarar arbetssättet: Kran, Vertikal pump, Horisontell pump, Vibrationsfri betong – kran, Vibrationsfri betong – vertikal pump eller Vibrationsfri betong – horisontell pump.',
    'Referenstiden räknas utifrån mängden, referenstiden per enhet och eventuella metodval. Du kan justera referenstiden för den aktuella raden utan att ändra källans ursprungliga värde.',
    'Fyll vid behov i Egen uppskattad tid. Den visar din egen bedömning och redovisas separat från referenstiden.',
    'Kontrollera arbetsmomenten och totalsummorna Total referenstid och Total egen uppskattad tid.',
    'Spara tidsuppskattningen fristående eller koppla den till ett befintligt projekt. Nya projekt skapas separat via boxen Skapa Projekt på startsidan. Du kan även skapa PDF för att spara eller dela underlaget.'
  ] },
  { title: 'Dagbok', body: [
    'Öppna Dagbok från startsidan. Dagboken är personlig och visar dina egna tidsregistreringar på företagets projekt.',
    'Tryck på Registrera tid. Välj projekt och datum för arbetet.',
    'Välj hur du vill ange tiden: skriv in antal arbetade timmar direkt, eller välj Start och sluttid. Om du använder start- och sluttid väljer du även rast. Den arbetade tiden räknas då ut automatiskt.',
    'Skriv en kommentar om arbetet om du vill. Du kan välja en tidigare sparad kommentar i listan eller skriva en ny. Nya kommentarer kan återanvändas vid senare registreringar.',
    'Tryck på Spara tid. Du kan registrera flera arbetspass på samma projekt och flera olika projekt samma dag. Du kan också välja ett tidigare datum för att efterregistrera arbetstid.',
    'I dagboken kan du växla mellan Dag, Vecka och Månad. Använd pilarna för att bläddra mellan perioder eller tryck på Idag för att gå tillbaka till dagens datum.',
    'Översikten visar total arbetstid och hur tiden fördelas per projekt. Under registreringarna visas varje arbetspass med projekt, arbetstid och eventuell kommentar.',
    'Använd Visa för att filtrera översikten till ett visst projekt. Du kan redigera en registrering eller ta bort den med respektive knapp vid registreringen.',
    'Skapa PDF med knappen PDF. Som standard används den period som visas i dagboken. Markera Egen PDF-period om du vill ange ett eget från- och tilldatum. PDF-filen kan omfatta valt projekt eller samtliga projekt beroende på projektfiltret.',
    'PDF-rapporten grupperar arbetstiden per projekt. Varje projekt får en egen summerad projekttid och visar datum samt arbetstid för respektive registrering. Starttid, sluttid och rast visas när de har registrerats. Kommentarer följer med under Arbetsmoment / kommentar. Total arbetstid för hela rapporten redovisas separat.'
  ] },
  { title: 'Spara beräkningar och skapa PDF', body: ['När du sparar ett resultat kan du ange ett eget namn (valfritt) och välja Spara beräkning för att spara det fristående under Sparade beräkningar.', 'Du kan i stället välja ett befintligt projekt och trycka på Spara till projekt. Nya projekt skapas separat via boxen Skapa Projekt på startsidan.', 'Öppna Sparade beräkningar för att hitta fristående kalkyler. Projektkopplade beräkningar finns i respektive projekt i Projektarkiv.', 'Välj Skapa PDF när funktionen erbjuder det för att skapa ett underlag att spara eller skriva ut. PDF-filerna använder företagets logotyp i sidhuvudet och ByggKalks logotyp i sidfoten.'] },
  { title: 'Projektöverblick', body: [
    'Öppna Projektöverblick för att se företagets projekt samlat med ansvariga medarbetare, startdatum, eventuellt planerat slutdatum och projektstatus.',
    'I Månadsöverblick väljer du startmånad och år. Innevarande månad är förvald. Ange hur många månader du vill visa, från 1 till 60. Föregående och Nästa flyttar tidsperioden en månad i taget.',
    'Tryck på 14 dagar för en rullande tvåveckorsvy från dagens datum. Föregående och Nästa flyttar då perioden 14 dagar. Idag återgår till dagens datum i den vy du använder. Månadsöverblick växlar tillbaka till månadsvisningen.',
    'Projekt med startdatum visas även om planerat slutdatum saknas. Tidslinjen sträcker sig då till slutet av den valda perioden och visar Slutdatum saknas. Inget slutdatum skapas automatiskt.',
    'Projektens färger visar status: Planerat, Aktivt eller Avslutat. Projekt och ansvariga visas i vänsterspalten. På mindre skärmar kan tidslinjen rullas i sidled.',
    'Tryck på projektnamnet eller den färgade tidslinjen för att öppna det projektet under Våra Projekt.',
    'Du kan lägga till, ändra eller ta bort planerat slutdatum inne i projektet. Samma behörighet gäller som för att skapa projekt. Startdatum är obligatoriskt; planerat slutdatum är frivilligt.',
    'Tryck på Visa PDF för att skapa en utskriftsvänlig PDF i liggande A4. PDF:en följer den valda tidsvyn och visar företagets logotyp uppe till höger och ByggKalks logotyp nere till höger.'
  ] },
  { title: 'Skapa Projekt', body: [
    'På startsidan finns en egen box som heter Skapa Projekt. Använd den när du vill registrera ett nytt projekt. Projekt skapas inte längre från beräkningsboxarna.',
    'Ange Projektnamn och Startdatum. Båda fälten är obligatoriska.',
    'Märkning, Planerat slutdatum och Kund/arbetsplats är frivilliga uppgifter.',
    'Under Projektmedlemmar är du själv redan med i projektet. Välj och lägg till de medarbetare som ska arbeta i projektet.',
    'Tryck på Skapa projekt. Det nya projektet kan därefter öppnas under Våra Projekt.'
  ] },
  { title: 'Projektarkiv', body: ['Öppna Projektarkiv från startsidan eller menyn för att se och hantera befintliga projekt. För att skapa ett nytt projekt använder du boxen Skapa Projekt på startsidan.', 'Använd filtret Visa projekt för att välja Mina projekt, Hela företaget eller ett visst företagsmedlems projekt.', 'Öppna ett projekt för att se projektuppgifter, beräkningar och Fönster & dörrar. Du kan lägga till fasadbilder, markera fönster och dörrar, redigera mått och anteckningar samt skapa PDF-underlag.', 'Under Beräkningar hittar du kalkyler som sparats till projektet. Du kan öppna resultatet och redigera beräkningen eller tidsuppskattningen.', 'Under Ritningar och dokument kan du lägga till projektfiler, bland annat PDF, Word, Excel, PowerPoint, text, CSV, bilder samt DWG/DXF. Du kan öppna eller ladda ned och ta bort uppladdade filer.'] },
  { title: 'Interninfo – meddelanden inom företaget', body: ['Alla medarbetare och administratörer kan skicka interninfo. Öppna Interninfo och välj Ny information.', 'Skriv rubrik och meddelande. Du kan bifoga upp till 8 filer, högst 15 MB per fil, till exempel bilder, materialspecifikationer, PDF eller Office-dokument.', 'Välj Alla medlemmar i företaget för att nå hela företaget, Välj en eller flera medlemmar för ett privat utskick eller Endast Superuser för att skicka direkt till Global Superuser.', 'Endast avsändaren och valda mottagare kan läsa ett person- eller gruppadresserat meddelande. Global Superuser får inte automatiskt tillgång till sådana meddelanden.', 'Mottagare kan öppna bilagor och markera meddelanden som lästa. Administratörer kan dessutom följa läskvitton och hantera företagets inlägg.'] },
  { title: 'Installera ByggKalk på hemskärmen', body: ['iPhone: Öppna ByggKalk i Safari. Tryck på Dela-knappen (fyrkant med pil upp), välj Lägg till på hemskärmen och bekräfta med Lägg till. Öppna sedan ByggKalk från den nya ikonen.', 'Android: Öppna ByggKalk i Chrome. Tryck på menyn med tre punkter och välj Installera app eller Lägg till på startskärmen (texten kan variera). Följ instruktionerna på skärmen.', 'Om installationsvalet inte visas: kontrollera att du använder Safari på iPhone eller Chrome på Android och att sidan har laddats färdigt.'] },
  { title: 'Aktivera pushnotiser', body: ['Öppna ByggKalk på mobilen och logga in. På iPhone måste ByggKalk först vara tillagd på hemskärmen och öppnas från appikonen – pushnotiser fungerar inte när appen bara används som en vanlig Safari-flik.', 'Öppna Interninfo och tryck på Aktivera under Pushnotiser.', 'När mobilen frågar om tillåtelse väljer du Tillåt. Därefter visas att pushnotiser är aktiverade på enheten.', 'På Android: använd Chrome och välj Tillåt när frågan om notiser visas. Om appen erbjuder installation på hemskärmen bör du installera den först.', 'Om det inte fungerar: kontrollera att notiser är tillåtna för ByggKalk i mobilens inställningar. På iPhone hittar du appens notisinställningar under Inställningar > Notiser. Öppna sedan ByggKalk igen och försök aktivera på nytt.'] }
];


const orderedSections = [
  sections.find(section => section.title === 'Kom igång med beräkningarna'),
  sections.find(section => section.title === 'Skapa Projekt'),
  sections.find(section => section.title === 'Dagbok'),
  { ...sections.find(section => section.title === 'Projektarkiv'), title: 'Våra Projekt' },
  sections.find(section => section.title === 'Projektöverblick'),
  sections.find(section => section.title === 'Tidsuppskattning'),
  { ...sections.find(section => section.title === 'Spara beräkningar och skapa PDF'), title: 'Sparade beräkningar' },
  sections.find(section => section.title === 'Materialåtgång'),
  { ...sections.find(section => section.title === 'Fönster och dörrar – dokumentation'), title: 'Fönster & dörrar' },
  sections.find(section => section.title === 'Reglar, stomme och panel'),
  sections.find(section => section.title === 'Takberäkning'),
  { title: 'Staket', body: [
    'Öppna Staket och välj de mått och material som ska användas.',
    'Ange staketets längd och höjd i meter.',
    'Ange brädans bredd, fritt mellanrum och önskad inköpslängd. Fyll även i spill i procent.',
    'Resultatet visar beräknad mängd staketbrädor och ett separat inköpsförslag.'
  ] },
  { title: 'Fasad & panel', body: [
    'Öppna Fasad & panel från startsidan. Beräkningsvyn visar direkt fälten för fasadens och materialens mått.',
    'Ange väggens längd och höjd i meter.',
    'Ange panelbrädans bredd och fritt mellanrum i millimeter.',
    'Ange lockläktens bredd i millimeter och önskat spill i procent.',
    'Ange separat inköpslängd i meter för panelbrädor och lockläkt.',
    'Resultatet visar panelbrädor och lockläkt var för sig, med beräknad löpmeter och separat inköpsförslag.',
    'Beräkningen avser stående material. Kantavslut, hörn, över- och underliggande konstruktion samt infästning ingår inte och behöver vid behov läggas till separat.'
  ] },
  sections.find(section => section.title === 'Trall'),
  sections.find(section => section.title === 'Smyg och foder'),
  sections.find(section => section.title === 'Interninfo – meddelanden inom företaget'),
  sections.find(section => section.title === 'Installera ByggKalk på hemskärmen'),
  sections.find(section => section.title === 'Aktivera pushnotiser')
].filter(Boolean);

function HelpSection({ section, open, onToggle }) {
  return <section className="help-section">
    <button className="help-section-toggle" onClick={onToggle} aria-expanded={open}>
      <span>{section.title}</span><ChevronDown size={17} className={open ? 'is-open' : ''}/>
    </button>
    {open && <div className="help-section-body"><ol>{section.body.map((line,index)=><li key={index}>{line}</li>)}</ol></div>}
  </section>;
}

export default function HelpPanel({ isAdmin, onClose }) {
  const [openSection,setOpenSection]=useState(0);
  return <div className="modal-backdrop help-backdrop" onClick={onClose}>
    <section className="help-modal" role="dialog" aria-modal="true" aria-labelledby="help-title" onClick={event=>event.stopPropagation()}>
      <header className="help-modal-head">
        <div><span className="eyebrow">BYGGKALK</span><h2 id="help-title"><CircleHelp size={21}/> Hjälp & användarmanual</h2><p>Korta instruktioner för appens funktioner.</p></div>
        <button className="icon-button" onClick={onClose} aria-label="Stäng hjälp"><X/></button>
      </header>
      <div className="help-content">
        {orderedSections.map((section,index)=><HelpSection key={section.title} section={section} open={openSection===index} onToggle={()=>setOpenSection(current=>current===index?-1:index)}/>)}
        {isAdmin && <section className="help-admin">
          <h3>För administratörer – lägg till användare</h3>
          <ol>
            <li>Öppna <b>Admin</b> och välj <b>Hantera medlemmar</b>.</li>
            <li>Fyll i medarbetarens namn och e-postadress.</li>
            <li>Välj <b>Bjud in</b>. En ny användare får ett mejl med en inbjudan. En person som redan har ett ByggKalk-konto läggs till direkt.</li>
            <li>Välj den behörighet som ska gälla om du har rätt att göra det. En inbjuden person behöver öppna mejlet för att ansluta. En person som redan har ett ByggKalk-konto kan läggas till direkt.</li>
          </ol>
          <p>Under Hantera medlemmar kan behöriga användare hantera medlemmar utifrån sin roll. Tillgängliga åtgärder kan omfatta ändring av namn och telefonnummer, behörighet, lösenordsåterställning och borttagning från företaget.</p>
        </section>}
      </div>
    </section>
  </div>;
}
