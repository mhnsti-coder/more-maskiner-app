import React from 'react';
import {
  Layers, Ruler, Triangle, Hammer, ClipboardList, FolderOpen, FolderPlus,
  Save, Fence, House, CalendarDays, ChevronRight, UsersRound,
  ChartNoAxesColumnIncreasing, Clock3, Calculator
} from 'lucide-react';
import HOME_HERO_IMAGE from './homeHeroImage.js';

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

function SectionHeading({icon: Icon, children}) {
  return <div className="home-section-heading"><span className="home-heading-line"/><Icon className="home-heading-icon"/><h2>{children}</h2><span className="home-heading-line"/></div>;
}

function HomeCard({icon: Icon, title, description, onClick}) {
  return <button className="home-section-card" onClick={onClick}>
    <span className="home-section-icon"><Icon/></span>
    <span className="home-section-copy"><b>{title}</b><small>{description}</small></span>
    <span className="home-section-arrow"><ChevronRight/></span>
  </button>;
}

export default function HomeScreen({companyName,savedCount,onOpen,onCreateProject,onProjects,onSaved,onDiary,onProjectOverview}) {
  return <div className="home-screen">
    <div className="home-hero">
      <img src={'data:image/webp;base64,' + HOME_HERO_IMAGE} alt="ByggKalk – välkommen till ByggKalk" />
    </div>

    <button className="home-create-project" onClick={onCreateProject}>
      <span className="home-create-icon"><FolderPlus/></span>
      <span className="home-create-copy"><b>Skapa Projekt</b><small>Registrera projektuppgifter och välj medarbetare.</small></span>
      <span className="home-create-arrow"><ChevronRight/></span>
    </button>

    <section className="home-section">
      <SectionHeading icon={UsersRound}>Projekt och administration</SectionHeading>
      <div className="home-project-grid">
        <HomeCard icon={CalendarDays} title="Dagbok" description="Följ arbetstid och anteckningar per projekt." onClick={onDiary}/>
        <HomeCard icon={FolderOpen} title="Våra Projekt" description="Samla projekt, bilder och dokumentation." onClick={onProjects}/>
        <HomeCard icon={ChartNoAxesColumnIncreasing} title="Projektöverblick" description="Se projektens planerade perioder och ansvariga medarbetare." onClick={onProjectOverview}/>
      </div>
    </section>

    <section className="home-section">
      <SectionHeading icon={Clock3}>Planering och sparade beräkningar</SectionHeading>
      <div className="home-planning-grid">
        <HomeCard icon={Clock3} title="Tidsuppskattning" description="Beräkna och samla arbetstid för projekt." onClick={()=>onOpen('time-estimate')}/>
        <HomeCard icon={Save} title="Sparade beräkningar" description={savedCount + ' sparade beräkningar.'} onClick={onSaved}/>
      </div>
    </section>

    <section className="home-section home-calculations">
      <SectionHeading icon={Calculator}>Beräkningar</SectionHeading>
      <div className="home-calculation-grid">
        {cards.map(([id,title,desc,Icon,mode])=><HomeCard key={title} icon={Icon} title={title} description={desc} onClick={()=>onOpen(id,mode)}/>)}
      </div>
    </section>
    <div className="home-bottom-accent" aria-hidden="true"/>
  </div>;
}
