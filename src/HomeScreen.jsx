import React from 'react';
import { Layers, Ruler, Triangle, Hammer, ClipboardList, FolderOpen, Save, MessageSquare } from 'lucide-react';

const cards = [
  ['roof','Takberäkning','Takpannor, läkt och råspont',Triangle],
  ['trall','Trall','Brädor, bjälkar och skruv',Hammer],
  ['trim','Smyg & foder','Beräkna smyg och foder',ClipboardList],
  ['openings','Fönster & dörrar','Fotografera fasader och markera öppningar',Ruler],
];

export default function HomeScreen({companyName,savedCount,onOpen,onProjects,onSaved}) {
  return <div className="home-screen">
    <header className="home-heading">
      <div className="brand-mark">BK</div>
      <div><span className="eyebrow">BYGGKALK</span><h1>Vad vill du göra?</h1><p>{companyName} · Välj en funktion för att komma igång.</p></div>
    </header>
    <div className="home-grid">
      <button className="home-card" onClick={()=>onOpen('materials')}>
        <span className="home-card-icon"><Layers/></span><b className="home-card-title">Material &amp; virke</b>
        <span className="home-card-desc">Materialåtgång, virkesberäkning, staket och panel.</span><span className="home-card-arrow">Öppna →</span>
      </button>
      {cards.map(([id,title,desc,Icon])=><button className="home-card" key={id} onClick={()=>onOpen(id)}>
        <span className="home-card-icon"><Icon/></span><b className="home-card-title">{title}</b><span className="home-card-desc">{desc}</span><span className="home-card-arrow">Öppna →</span>
      </button>)}
      <button className="home-card" onClick={onProjects}><span className="home-card-icon"><FolderOpen/></span><b className="home-card-title">Projektarkiv</b><span className="home-card-desc">Samla projekt, bilder och dokumentation.</span><span className="home-card-arrow">Öppna →</span></button>
      <button className="home-card" onClick={onSaved}><span className="home-card-icon"><Save/></span><b className="home-card-title">Sparade beräkningar</b><span className="home-card-desc">{savedCount} sparade beräkningar.</span><span className="home-card-arrow">Öppna →</span></button>
    </div>
    <button className="home-card home-quick-link" onClick={()=>onOpen('interninfo')}>
      <span className="home-card-icon"><MessageSquare/></span><span><b className="home-card-title">Interninfo</b><span className="home-card-desc">Företagets interna information och meddelanden</span></span><span className="home-card-arrow">Öppna →</span>
    </button>
  </div>;
}
