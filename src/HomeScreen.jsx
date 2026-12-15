import React from 'react';
import { Layers, Ruler, Triangle, Hammer, ClipboardList, FolderOpen, FolderPlus, Save, Fence, House, CalendarDays } from 'lucide-react';

const cards = [
  ['material','Materialåtgång','Skivor, skruv, puts, block och övrigt byggmaterial',Layers],
  ['openings','Fönster & dörrar','Fotografera fasader och markera öppningar',Ruler],
  ['wall','Reglar, stomme & panel','Reglar, stomme och panel för flera väggar och gavlar – inklusive kompletterande virke.',Ruler],
  ['roof','Takberäkning','Takpannor, läkt och råspont',Triangle],
  ['fence','Staket','Beräkna stående staketbrädor, dimensioner och mellanrum',Fence,'fence'],
  ['fence','Fasad & panel','Panelbrädor och lockläkt för husfasaden',House,'cladding'],
  ['trall','Trall','Brädor, bjälkar och skruv',Hammer],
  ['trim','Smyg & foder','Beräkna smyg och foder',ClipboardList],
];

export default function HomeScreen({companyName,savedCount,onOpen,onCreateProject,onProjects,onSaved,onDiary,onProjectOverview}) {
  return <div className="home-screen">
    <header className="home-heading">
      <div><span className="eyebrow">BYGGKALK</span><h1>Vad vill du göra?</h1><p>{companyName} · Välj en funktion för att komma igång.</p></div>
    </header>
    <div className="home-grid">
      <button className="home-card home-card-quiet home-card-diary" onClick={onDiary}>
        <span className="home-card-icon"><CalendarDays/></span>
        <span className="home-card-diary-copy"><b className="home-card-title">Dagbok</b><span className="home-card-desc">Följ arbetstid och anteckningar per projekt.</span></span>
        <span className="home-card-arrow">Öppna →</span>
      </button>
      <button className="home-card home-card-quiet home-card-projects" onClick={onCreateProject}>
        <span className="home-card-icon"><FolderPlus/></span>
        <span className="home-card-projects-copy"><b className="home-card-title">Skapa Projekt</b><span className="home-card-desc">Registrera projektuppgifter och välj medarbetare.</span></span>
        <span className="home-card-arrow">Öppna →</span>
      </button>
      <button className="home-card home-card-quiet home-card-projects" onClick={onProjects}>
        <span className="home-card-icon"><FolderOpen/></span>
        <span className="home-card-projects-copy"><b className="home-card-title">Våra Projekt</b><span className="home-card-desc">Samla projekt, bilder och dokumentation.</span></span>
        <span className="home-card-arrow">Öppna →</span>
      </button>
      <button className="home-card home-card-quiet home-card-projects" onClick={onProjectOverview}>
        <span className="home-card-icon"><FolderOpen/></span>
        <span className="home-card-projects-copy"><b className="home-card-title">Projektöverblick</b><span className="home-card-desc">Se projektens planerade perioder och ansvariga medarbetare.</span></span>
        <span className="home-card-arrow">Öppna →</span>
      </button>
      {cards.map(([id,title,desc,Icon,mode])=><button className="home-card" key={title} onClick={()=>onOpen(id,mode)}>
        <span className="home-card-icon"><Icon/></span><b className="home-card-title">{title}</b><span className="home-card-desc">{desc}</span><span className="home-card-arrow">Öppna →</span>
      </button>)}

      <button className="home-card home-card-quiet" onClick={()=>onOpen('time-estimate')}><span className="home-card-icon"><ClipboardList/></span><b className="home-card-title">Tidsuppskattning</b><span className="home-card-desc">Beräkna och samla arbetstid för projekt.</span><span className="home-card-arrow">Öppna →</span></button>
      <button className="home-card home-card-quiet" onClick={onSaved}><span className="home-card-icon"><Save/></span><b className="home-card-title">Sparade beräkningar</b><span className="home-card-desc">{savedCount} sparade beräkningar.</span><span className="home-card-arrow">Öppna →</span></button>
    </div>
  </div>;
}
