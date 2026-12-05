import React from 'react';
import { ArrowLeft, Layers, Ruler, Fence, House } from 'lucide-react';

const options = [
  {id:'material',title:'Materialberäkning',desc:'Skivor, skruv, puts, block och övrigt byggmaterial',Icon:Layers},
  {id:'wall',title:'Virkesberäkning',desc:'Väggar, gavlar, reglar, panel och kompletterande virke',Icon:Ruler},
  {id:'fence',mode:'fence',title:'Staket',desc:'Ribbor, dimensioner och valda mellanrum',Icon:Fence},
  {id:'fence',mode:'cladding',title:'Husfasad / panel med lockläkt',desc:'Panelbrädor, lockläkt och valda mellanrum',Icon:House},
];

export default function MaterialsWorkspace({onBack,onOpen}) {
  return <div className="tool-content">
    <section className="page-heading"><div><div className="eyebrow">BYGGKALK / BERÄKNINGAR</div><h1>Material &amp; virke</h1><p>Välj vilken typ av beräkning du vill göra.</p></div></section>
    <div className="home-grid material-choice-grid">
      {options.map(item=><button className="home-card" key={item.title} onClick={()=>onOpen(item.id,item.mode)}>
        <span className="home-card-icon"><item.Icon/></span><b className="home-card-title">{item.title}</b><span className="home-card-desc">{item.desc}</span><span className="home-card-arrow">Öppna →</span>
      </button>)}
    </div>
    <button className="home-back" onClick={onBack}><ArrowLeft size={16}/> Till startsidan</button>
  </div>;
}
