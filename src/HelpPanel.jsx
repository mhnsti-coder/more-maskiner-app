import React, { useState } from 'react';
import { X, ChevronDown, CircleHelp } from 'lucide-react';

const sections = [
  { title: 'Kom igång med beräkningarna', body: ['Välj funktion på startsidan eller i menyn.', 'Fyll i mått och materialval. Resultatet räknas fram automatiskt.', 'Kontrollera alltid mått och enheter innan du använder resultatet.'] },
  { title: 'Materialåtgång', body: ['Välj materialgrupp och därefter dimension eller material.', 'Ange ytan i m² och vid behov längd per bräda eller regel.', 'Spill visas i ett separat inköpsförslag. Grundberäkningen ändras inte av spillpåslaget.'] },
  { title: 'Reglar, stomme och panel', body: ['Välj virkesgrupp och fyll i längd och höjd för varje vägg eller gavel.', 'Välj centrumavstånd eller dimension. Markera Gavelspets när ytan är en gavel.', 'Lägg till fler väggar vid behov. För regelgruppen kan du även välja syll, hammarband och bärlina samt lägga till kompletterande virke.'] },
  { title: 'Takberäkning', body: ['Välj takpannetyp och ange takmåtten eller den totala takytan.', 'Välj vad som ska göras med råsponten: Inget, Endast lös råspont, Endast råspontluckor eller Båda. Ett takbyte innebär inte automatiskt att råsponten behöver bytas.', 'För varje material som ska bytas väljer du om mängden ska anges i procent av takytan eller direkt i m². Det gäller både när du väljer endast ett material och när du väljer Båda.', 'Vid valet Båda gör du valet separat för lös råspont och råspontluckor. Du kan alltså blanda procent och m². En angiven yta i m² får inte överstiga takets totala yta.', 'Välj därefter längder för läkt och de råspontmaterial som ska användas.'] },
  { title: 'Trall', body: ['Välj tralldimension och ange altanens långsida och kortsida i meter.', 'Du kan ange en separat area för skruvberäkningen. Lämnar du fältet tomt används måtten.', 'De fem brädlängderna visas som alternativ – de ska inte summeras.'] },
  { title: 'Smyg och foder', body: ['Lägg till en rad för varje fönster- eller dörrtyp.', 'Välj typ, ange bredd och höjd i dm, antal och foderbredd.', 'Du kan lägga till flera rader och se resultatet samlat.'] },
  { title: 'Fönster och dörrar – dokumentation', body: ['Öppna Fönster & dörrar och starta en ny dokumentation.', 'Lägg till fasadbilder och tryck på bilden där ett fönster eller en dörr sitter.', 'Välj typ, ange modulmått och spara markeringen. Avsluta med Spara dokumentation eller Spara PDF.', 'Den visuella dokumentationen sparas lokalt på enheten och synkas inte automatiskt till företagets arkiv.'] },
  { title: 'Staket och panel', body: ['Öppna Staket & panel och välj Staket eller Panel med lockläkt.', 'Ange mått, dimensioner och mellanrum enligt fälten.', 'Resultatet visar mängder och ett separat inköpsförslag.'] },
  { title: 'Tidsuppskattning', body: [
    'Öppna Tidsuppskattning och skriv vad du ska bygga eller vilket arbete du vill hitta i sökfältet Vad ska du bygga? Tryck på Sök.',
    'Om materialval visas kan du välja det eller de material som passar. Alternativen bygger på material som förekommer i sökträffarnas källtexter.',
    'Öppna Arbetsmoment. Markera ett eller flera arbetsmoment i listan och tryck på Klar för att stänga listan. Tryck sedan på Lägg till valda.',
    'Du kan söka igen och lägga till fler arbetsmoment. Du kan också dölja sökresultaten medan du arbetar och visa dem igen när du vill fortsätta.',
    'Ange mängden för varje arbetsmoment. Använd enheten som visas på raden; den hämtas från källunderlaget.',
    'Referenstiden räknas utifrån mängden och referenstiden per enhet. Du kan justera referenstiden för den aktuella raden utan att ändra källans ursprungliga värde.',
    'Fyll vid behov i Egen tid. Den visar din egen uppskattning och redovisas separat från referenstiden.',
    'Kontrollera arbetsmomenten och totalsummorna Total referenstid och Total egen uppskattad tid.',
    'Välj projekt i sparfunktionen för att spara tidsuppskattningen i projektet. Skapa PDF om du vill spara eller dela ett underlag.'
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
  { title: 'Spara beräkningar och skapa PDF', body: ['När ett resultat visas kan du välja Spara. Du kan ange ett eget namn eller använda funktionens namn.', 'Öppna Sparade beräkningar för att hitta företagets sparade kalkyler.', 'Välj Skapa PDF för att spara eller skriva ut ett beräkningsunderlag.', 'PDF-filerna visar företagets egen logotyp i sidhuvudet och ByggKalks logotyp i sidfoten. Den aktuella företagslogotypen används även efter att den har bytts.'] },
  { title: 'Projektarkiv', body: ['Öppna Projektarkiv från startsidan eller menyn.', 'Använd projektarkivet för att samla projektinformation och tillhörande underlag. Öppna ett projekt och välj Lägg till bilder för att välja en eller flera bilder från mobilens bildbibliotek eller datorns filväljare. Bilderna sparas i det aktuella projektet.'] },
  { title: 'Interninfo – meddelanden inom företaget', body: ['Alla medarbetare och administratörer kan skicka interninfo. Öppna Interninfo och välj Ny information.', 'Skriv rubrik och meddelande. Du kan bifoga upp till 8 filer, högst 15 MB per fil, till exempel bilder, materialspecifikationer, PDF eller Office-dokument.', 'Välj Alla medlemmar i företaget för att nå hela företaget, Välj en eller flera medlemmar för ett privat utskick eller Endast Superuser för att skicka direkt till Global Superuser.', 'Endast avsändaren och valda mottagare kan läsa ett person- eller gruppadresserat meddelande. Global Superuser får inte automatiskt tillgång till sådana meddelanden.', 'Mottagare kan öppna bilagor och markera meddelanden som lästa. Administratörer kan dessutom följa läskvitton och hantera företagets inlägg.'] },
  { title: 'Installera ByggKalk på hemskärmen', body: ['iPhone: Öppna ByggKalk i Safari. Tryck på Dela-knappen (fyrkant med pil upp), välj Lägg till på hemskärmen och bekräfta med Lägg till. Öppna sedan ByggKalk från den nya ikonen.', 'Android: Öppna ByggKalk i Chrome. Tryck på menyn med tre punkter och välj Installera app eller Lägg till på startskärmen (texten kan variera). Följ instruktionerna på skärmen.', 'Om installationsvalet inte visas: kontrollera att du använder Safari på iPhone eller Chrome på Android och att sidan har laddats färdigt.'] },
  { title: 'Aktivera pushnotiser', body: ['Öppna ByggKalk på mobilen och logga in. På iPhone måste ByggKalk först vara tillagd på hemskärmen och öppnas från appikonen – pushnotiser fungerar inte när appen bara används som en vanlig Safari-flik.', 'Öppna Interninfo och tryck på Aktivera under Pushnotiser.', 'När mobilen frågar om tillåtelse väljer du Tillåt. Därefter visas att pushnotiser är aktiverade på enheten.', 'På Android: använd Chrome och välj Tillåt när frågan om notiser visas. Om appen erbjuder installation på hemskärmen bör du installera den först.', 'Om det inte fungerar: kontrollera att notiser är tillåtna för ByggKalk i mobilens inställningar. På iPhone hittar du appens notisinställningar under Inställningar > Notiser. Öppna sedan ByggKalk igen och försök aktivera på nytt.'] }
];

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
        {sections.map((section,index)=><HelpSection key={section.title} section={section} open={openSection===index} onToggle={()=>setOpenSection(current=>current===index?-1:index)}/>)}
        {isAdmin && <section className="help-admin">
          <h3>För administratörer – lägg till användare</h3>
          <ol>
            <li>Öppna <b>Admin</b> och välj <b>Hantera medlemmar</b>.</li>
            <li>Fyll i medarbetarens namn och e-postadress.</li>
            <li>Välj <b>Bjud in</b>. En ny användare får ett mejl med en inbjudan. En person som redan har ett ByggKalk-konto läggs till direkt.</li>
            <li>En företagsägare kan välja om personen ska vara medarbetare eller administratör. En administratör kan bjuda in medarbetare.</li>
          </ol>
          <p>Under Hantera medlemmar kan behöriga administratörer se företagets användare och skicka lösenordsåterställning. Företagsägaren kan ändra roller. Borttagning av användare beror på behörighet.</p>
        </section>}
      </div>
    </section>
  </div>;
}
