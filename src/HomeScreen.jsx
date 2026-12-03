import React from 'react';
import { Layers, Ruler, Triangle, Hammer, ClipboardList, FolderOpen, Save } from 'lucide-react';
const cards = [
  ['roof','Takberäkning','Takpannor, läkt och råspont',Triangle],
  ['roof','Takberäkning','Takpannor, läkt och råspont',Triangle],
  ['trall','Trall','Brädor, bjälkar och skruv',Hammer],
  ['trim','Smyg & foder','Beräkna smyg och foder',ClipboardList],
  ['openings','Fönster & dörrar','Fotografera fasader och markera öppningar',Ruler],
];
export default function HomeScreen({companyName,savedCount,onOpen,onProjects,onSaved}) {
 return <div className="home-screen">
  <header className="home-heading"><div className="brand-mark">BK</div><div><span className="eyebrow">BYGGKALK</span><h1>Vad vill du göra?</h1><p>{companyName} · Välj en funktion för att komma igång.</p></div></header>
  <div className="home-grid">
   <section className="home-card-group" aria-label="Material och virke">
    <div className="home-card-group-heading"><span className="home-card-icon"><Layers/></span><div><b className="home-card-title">Material &amp; virke</b><span className="home-card-desc">Beräkna materialåtgång eller virke till väggar och gavlar.</span></div></div>
    <div className="home-card-group-options">
     <button className="home-card-group-option" onClick={()=>onOpen('material')}><b>Materialberäkning</b><span>Skivor, skruv, puts, block och övrigt byggmaterial</span><small>Öppna beräkning</small></button>
     <button className="home-card-group-option" onClick={()=>onOpen('wall')}><b>Virkesberäkning</b><span>Väggar, gavlar, reglar, panel och kompletterande virke</span><small>Öppna beräkning</small></button>
    </div>
   </section>
   {cards.map(([id,title,desc,Icon])=><button className="home-card" key={id} onClick={()=>onOpen(id)}><span className="home-card-icon"><Icon/></span><b className="home-card-title">{title}</b><span className="home-card-desc">{desc}</span><span className="home-card-arrow">Öppna →</span></button>)}
   <section className="home-card-group" aria-label="Staket och panelberäkningar">
    <div className="home-card-group-heading"><span className="home-card-icon"><Ruler/></span><div><b className="home-card-title">Staket &amp; panel</b><span className="home-card-desc">Beräkna material till staket och fasadpanel.</span></div></div>
    <div className="home-card-group-options">
     <button className="home-card-group-option" onClick={()=>onOpen('fence')}><b>Staket</b><span>Ribbor, dimensioner och valda mellanrum</span><small>Öppna beräkning</small></button>
     <button className="home-card-group-option" onClick={()=>onOpen('fence')}><b>Panel med lockläkt</b><span>Panelbrädor, lockläkt och valda mellanrum</span><small>Öppna beräkning</small></button>
    </div>
   </section>
   <button className="home-card" onClick={onProjects}><span className="home-card-icon"><FolderOpen/></span><b className="home-card-title">Projektarkiv</b><span className="home-card-desc">Samla beräkningar när du själv vill.</span><span className="home-card-arrow">Öppna →</span></button>

   <button className="home-card" onClick={onSaved}><span className="home-card-icon"><Save/></span><b className="home-card-title">Sparade beräkningar</b><span className="home-card-desc">{savedCount} sparade beräkningar.</span><span className="home-card-arrow">Öppna →</span></button>

  </div>
 </div>;
}
