import React from 'react';
import { Layers, Ruler, Triangle, Hammer, ClipboardList, FolderOpen, Save, MessageSquare, Fence, House } from 'lucide-react';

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

export default function HomeScreen({companyName,savedCount,unreadCount=0,onOpen,onProjects,onSaved}) {
  return <div className="home-screen">
    <button className="home-interninfo" onClick={()=>onOpen('interninfo')}>
      <span className="home-interninfo-icon"><MessageSquare size={20}/></span>
      <span className="home-interninfo-copy"><b>Interninfo</b><small>Företagets interna information och meddelanden</small></span>
      {unreadCount>0&&<span className="home-interninfo-badge">{unreadCount>99?'99+':unreadCount} olästa</span>}<span className="home-interninfo-action">Öppna →</span>
    </button>
    <header className="home-heading">
      <div><span className="eyebrow">BYGGKALK</span><h1>Vad vill du göra?</h1><p>{companyName} · Välj en funktion för att komma igång.</p></div>
    </header>
    <div className="home-grid">
      {cards.map(([id,title,desc,Icon,mode])=><button className="home-card" key={title} onClick={()=>onOpen(id,mode)}>
        <span className="home-card-icon"><Icon/></span><b className="home-card-title">{title}</b><span className="home-card-desc">{desc}</span><span className="home-card-arrow">Öppna →</span>
      </button>)}
      <button className="home-card home-card-quiet" onClick={onProjects}><span className="home-card-icon"><FolderOpen/></span><b className="home-card-title">Projektarkiv</b><span className="home-card-desc">Samla projekt, bilder och dokumentation.</span><span className="home-card-arrow">Öppna →</span></button>
      <button className="home-card home-card-quiet" onClick={onSaved}><span className="home-card-icon"><Save/></span><b className="home-card-title">Sparade beräkningar</b><span className="home-card-desc">{savedCount} sparade beräkningar.</span><span className="home-card-arrow">Öppna →</span></button>
    </div>
  </div>;
}
