import React, { useMemo, useState } from 'react';
import { ArrowLeft, Plus, Trash2, Save, Printer, Info, Clock3, Search } from 'lucide-react';
import { TIME_ESTIMATE_DATA } from './timeEstimateData.js';
import { calculateTimeEstimate, findTimeEstimateItem, getTimeEstimateSpecialType } from './timeEstimateEngine.js';
import { downloadTimeEstimatePdf } from './pdfExport.js';
import './time-estimate.css';

const decimal = value => String(value ?? '').replace('.', ',');
const formatHours = value => Number.isFinite(value)
  ? new Intl.NumberFormat('sv-SE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value) + ' h'
  : '–';
const normalizePoint = value => String(value || '').padStart(3, '0');
const hasPoint = (item, art, points) => item?.workArt === art && points.includes(normalizePoint(item.point));
const conditionsFor = item => TIME_ESTIMATE_DATA.conditions.filter(condition => {
  const parts = String(condition.key || '').split('/');
  if (parts.length !== 2 || parts[0].trim() !== item?.chapterCode) return false;
  const pointText = parts[1].trim();
  const current = normalizePoint(item?.point);
  if (pointText === current) return true;
  const range = pointText.match(/^(\\d+)\\s*[–-]\\s*(\\d+)$/);
  if (!range) return false;
  const value = Number(current), start = Number(range[1]), end = Number(range[2]);
  return Number.isFinite(value) && value >= start && value <= end;
});
const unitOptions = ['m²','m','st','kg','m³','ton'];
// Material choices are exposed only when the source activity/comment actually names them.
const MATERIAL_TERMS = [
  { name: 'Trä', patterns: [/trä/i, /virke/i, /golvbjälk/i, /trästomm/i] },
  { name: 'Betong', patterns: [/betong/i, /lättbetong/i, /håldeck/i, /hdf/i] },
  { name: 'Stål', patterns: [/stål/i] },
];
const materialsForItem = item => {
  const sourceText = [item?.activity, item?.comment, item?.chapterName].filter(Boolean).join(' ');
  return MATERIAL_TERMS.filter(material => material.patterns.some(pattern => pattern.test(sourceText))).map(material => material.name);
};

function newLine(item) {
  return {
    id: crypto.randomUUID(),
    itemId: item.id,
    quantity: '',
    referenceRateOverride: item.referenceRate == null ? '' : String(item.referenceRate),
    ownTime: '',
    isRenovation: false,
    preCut: false,
    treatedPercent: '',
    workHeight: '',
    heightFromLift: false,
    concreteMethod: '',
    passages: '',
    wallType: '101',
    liftEligible: true,
    roofScaffold: false,
    isMainWindowReplacement: false,
    windowContractCount: '',
  };
}

export default function TimeEstimateCalculator({
  company, session, projects = [], initialValue = null, editingId = '',
  selectedProjectId = '', onSave, onBack,
}) {
  const [lines, setLines] = useState(() => initialValue?.lines || []);
  const [estimateTitle, setEstimateTitle] = useState(initialValue?.title || 'Tidsuppskattning');
  const [itemSearch, setItemSearch] = useState('');
  const [searchedQuery, setSearchedQuery] = useState('');
  const [showSearchResults, setShowSearchResults] = useState(true);
  const [selectedMaterials, setSelectedMaterials] = useState([]);
  const [selectedWorkItemIds, setSelectedWorkItemIds] = useState([]);
  const [projectChoice, setProjectChoice] = useState(initialValue?.projectId || selectedProjectId || '');
  const [newProject, setNewProject] = useState({ name: '', customer: '', address: '' });
  const [recordId, setRecordId] = useState(editingId || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [customDraft, setCustomDraft] = useState({ description: '', quantity: '', unit: 'm²', ownTime: '' });
  const [showCustom, setShowCustom] = useState(false);

  const allItems = useMemo(() => [...TIME_ESTIMATE_DATA.items, ...TIME_ESTIMATE_DATA.unscheduled], []);
    const searchAliases = useMemo(() => {
    const query = searchedQuery.trim().toLocaleLowerCase('sv-SE');
    if (!query) return [];
    if (query.includes('altan')) {
      // The source directs visible trall floors to work type 23, points 401–403; expose these when users search for an altan.
      return allItems.filter(item =>
        item.workArt === 23 && ['401','402','403'].includes(item.point)
      );
    }
    if (query.includes('trall')) {
      // The source comment under work type 24, point 104 directs visible trall floors to work type 23, points 401–403.
      return allItems.filter(item =>
        (item.workArt === 23 && ['401','402','403'].includes(item.point)) ||
        (item.workArt === 24 && ['104','109'].includes(item.point))
      );
    }
    return [];
  }, [allItems, searchedQuery]);
  const filteredItems = useMemo(() => {
    const query = searchedQuery.trim().toLocaleLowerCase('sv-SE');
    if (!query) return [];
    const direct = allItems.filter(item =>
      [item.point, item.activity, item.chapterName, item.comment, item.workArtName]
        .join(' ').toLocaleLowerCase('sv-SE').includes(query)
    );
    const merged = [...direct, ...searchAliases];
    return merged.filter((item, index) => merged.findIndex(other => other.id === item.id) === index);
  }, [allItems, searchedQuery, searchAliases]);
  const materialOptions = useMemo(() => [...new Set(filteredItems.flatMap(materialsForItem))].sort((a, b) => a.localeCompare(b, 'sv-SE')), [filteredItems]);
  const visibleItems = useMemo(() => filteredItems.filter(item =>
    !selectedMaterials.length || materialsForItem(item).some(material => selectedMaterials.includes(material))
  ), [filteredItems, selectedMaterials]);
  const toggleChoice = (setter, value) => setter(current =>
    current.includes(value) ? current.filter(item => item !== value) : [...current, value]
  );
  const toggleMaterial = value => {
    toggleChoice(setSelectedMaterials, value);
    setSelectedWorkItemIds([]);
  };
  const clearSearchFilters = () => { setSelectedMaterials([]); setSelectedWorkItemIds([]); };
  const addChosenItems = () => {
    const chosen = visibleItems.filter(item => selectedWorkItemIds.includes(item.id));
    chosen.forEach(item => addSelectedItem(item.id, true));
    setSelectedWorkItemIds([]);
    setShowSearchResults(true);
  };
  const calculation = useMemo(() => calculateTimeEstimate(lines), [lines]);
  const selectedProject = projects.find(project => project.id === projectChoice);
  const projectName = selectedProject?.name || (projectChoice === '__new__' ? newProject.name : '');

  const updateLine = (id, key, value) => {
    setLines(current => current.map(line => line.id === id ? { ...line, [key]: value } : line));
    setStatus('');
  };
  const addSelectedItem = (itemId, keepSearch = false) => {
    const selectedItem = findTimeEstimateItem(itemId);
    if (!selectedItem) return;
    if (selectedItem.workArt === 51 && selectedItem.point === '101' && lines.some(line => {
      const existing = findTimeEstimateItem(line.itemId);
      return existing?.workArt === 51 && existing?.point === '101';
    })) {
      setError('Punkt 101 för gemensamma arbeten kan bara läggas till en gång.');
      return;
    }
    setLines(current => [...current, newLine(selectedItem)]);
    if (!keepSearch) {
      setItemSearch('');
      setSearchedQuery('');
      clearSearchFilters();
    }
    setError('');
    setStatus('');
  };
  const addCustomLine = () => {
    if (!customDraft.description.trim()) { setError('Skriv en beskrivning av det egna arbetsmomentet.'); return; }
    setLines(current => [...current, {
      id: crypto.randomUUID(), custom: true, description: customDraft.description.trim(),
      quantity: customDraft.quantity, unit: customDraft.unit, ownTime: customDraft.ownTime,
    }]);
    setCustomDraft({ description: '', quantity: '', unit: 'm²', ownTime: '' });
    setShowCustom(false);
    setError('');
  };
  const removeLine = id => setLines(current => current.filter(line => line.id !== id));

  const save = async destination => {
    if (!lines.length) { setError('Lägg till minst ett arbetsmoment innan du sparar.'); return; }
    if (destination === 'project' && !projectChoice) { setError('Välj ett befintligt projekt.'); return; }
    if (destination === 'new' && !newProject.name.trim()) { setError('Ange ett namn på det nya projektet.'); return; }
    setBusy(true); setError(''); setStatus('');
    try {
      const targetProjectId = destination === 'project' ? projectChoice : '';
      const input = { title: estimateTitle.trim() || 'Tidsuppskattning', lines, projectId: targetProjectId };
      const saved = await onSave({
        title: input.title, input, result: calculation,
        projectId: targetProjectId,
        newProject: destination === 'new' ? newProject : null,
        editingId: recordId,
      });
      if (saved?.recordId) setRecordId(saved.recordId);
      setProjectChoice(saved?.projectId || targetProjectId || '');
      setStatus(destination === 'saved'
        ? 'Sparat under Sparade beräkningar.'
        : destination === 'new'
          ? 'Projektet skapades och tidsuppskattningen sparades där.'
          : 'Sparat till projektet ' + (saved?.projectName || projects.find(project => project.id === targetProjectId)?.name || '') + '.');
    } catch (saveError) {
      setError(saveError?.message || 'Tidsuppskattningen kunde inte sparas.');
    } finally { setBusy(false); }
  };

  const exportPdf = async () => {
    try {
      await downloadTimeEstimatePdf({
        companyId: company.id, companyName: company.name, companyLogoPath: company.logo_path || '',
        title: estimateTitle, project: selectedProject || (projectChoice === '__new__' ? newProject : null),
        lines: calculation.lines, totalReferenceHours: calculation.totalReferenceHours,
        totalOwnHours: calculation.totalOwnHours, notices: calculation.notices,
      });
    } catch (pdfError) { setError(pdfError?.message || 'PDF kunde inte skapas.'); }
  };

  return <div className="time-estimate-page">
    <div className="te-topbar">
      <button type="button" className="te-back" onClick={onBack}><ArrowLeft size={17}/> Till startsidan</button>
      <span className="te-eyebrow">BYGGKALK / TIDSUPPSKATTNING</span>
    </div>
    <header className="te-heading">
      <div><h1>Tidsuppskattning</h1><p>Samla arbetsmoment från hela projektet och se båda tidsbedömningarna.</p><small className="te-heading-note">Ange uppmätt mängd enligt arbetsmomentets mätbestämmelser. Rätt enhet visas automatiskt.</small></div>
    </header>

    <section className="te-panel">
      <h2>Arbetsmoment i tidsuppskattningen</h2>
      <label className="te-field"><span>Vad ska du bygga?</span>
        <div className="te-search-row"><input value={itemSearch} onChange={event => setItemSearch(event.target.value)} onKeyDown={event => { if (event.key === 'Enter') { clearSearchFilters(); setSearchedQuery(itemSearch.trim()); setShowSearchResults(true); } }} placeholder="Sök t.ex. staket, altan, trall, innervägg…" /><button type="button" className="te-primary te-search-button" onClick={() => { clearSearchFilters(); setSearchedQuery(itemSearch.trim()); setShowSearchResults(true); }} disabled={!itemSearch.trim()}><Search size={17}/> Sök</button></div>
      </label>
      {searchedQuery && !showSearchResults && <button type="button" className="te-secondary te-show-results" onClick={() => setShowSearchResults(true)}>Visa sökresultat för ”{searchedQuery}”</button>}
      {searchedQuery && showSearchResults && <div className="te-field te-work-item-select">
        <div className="te-results-heading"><span className="te-field-label">Välj arbetsmoment – du kan lägga till flera</span><button type="button" className="te-hide-results" onClick={() => setShowSearchResults(false)}>Dölj sökresultat</button></div>
        {filteredItems.length > 0 && <div className="te-search-filters">
          <div className="te-filter-heading">
            <strong>Välj material och arbetsmoment</strong>
            {(selectedMaterials.length > 0 || selectedWorkItemIds.length > 0) && <button type="button" className="te-clear-filters" onClick={clearSearchFilters}>Återställ val</button>}
          </div>
          <div className="te-filter-dropdowns">
            {materialOptions.length > 0 && <details className="te-filter-dropdown">
              <summary>Material <span>{selectedMaterials.length ? `${selectedMaterials.length} valda` : 'Alla'}</span></summary>
              <div className="te-filter-menu">
                {materialOptions.map(option => <label key={option}><input type="checkbox" checked={selectedMaterials.includes(option)} onChange={() => toggleMaterial(option)}/><span>{option}</span></label>)}
                <button type="button" className="te-filter-done" onClick={event => { event.currentTarget.closest('details').open = false; }}>Klar</button>
              </div>
            </details>}
            <details className="te-filter-dropdown">
              <summary>Arbetsmoment <span>{selectedWorkItemIds.length ? `${selectedWorkItemIds.length} valda` : 'Välj flera'}</span></summary>
              <div className="te-filter-menu te-work-choice-menu">
                {visibleItems.slice(0,100).map(item => {
                  const alreadyAdded = lines.some(line => line.itemId === item.id);
                  return <label key={item.id} className={alreadyAdded ? 'te-choice-added' : ''}>
                    <input type="checkbox" checked={selectedWorkItemIds.includes(item.id)} disabled={alreadyAdded} onChange={() => toggleChoice(setSelectedWorkItemIds, item.id)}/>
                    <span><b>{item.activity}</b><small>{alreadyAdded ? 'Tillagd' : `${item.workArtName} · Punkt ${item.point} · ${item.referenceRate===null || item.unscheduled ? 'Referenstid saknas' : decimal(item.referenceRate)+' tim/'+item.unit}`}</small></span>
                  </label>;
                })}
                <button type="button" className="te-filter-done" onClick={event => { event.currentTarget.closest('details').open = false; }}>Klar</button>
              </div>
            </details>
          </div>
          <small>{visibleItems.length} arbetsmoment hittades. Välj material om du vill begränsa listan och markera sedan ett eller flera arbetsmoment.</small>
          {selectedWorkItemIds.length > 0 && <button type="button" className="te-primary te-add-chosen" onClick={addChosenItems}><Plus size={16}/> Lägg till valda ({selectedWorkItemIds.length})</button>}
        </div>}
        {filteredItems.length === 0 && <small className="te-search-empty">
          Inga arbetsmoment hittades för ”{searchedQuery}”.
          {/(altan|terrass)/i.test(searchedQuery) ? ' Källan har inget separat moment med namnet altan eller terrass. Prova att söka på trall eller lägg till arbetet som eget arbetsmoment.' : ' Prova ett annat sökord eller lägg till arbetet som eget arbetsmoment.'}
        </small>}
      </div>}
      {searchedQuery && showSearchResults && <div className="te-search-hint">Markera flera arbetsmoment i menyn och tryck på Lägg till valda. Sökningen ligger kvar medan du väljer fler.</div>}
      <div className="te-custom-toggle">
        <button type="button" className="te-secondary" onClick={() => setShowCustom(value => !value)}><Plus size={16}/> Eget arbetsmoment</button>
      </div>
      {showCustom && <div className="te-custom-form">
        <label className="te-field"><span>Beskrivning</span><input value={customDraft.description} onChange={event => setCustomDraft(value => ({ ...value, description: event.target.value }))} placeholder="Beskriv arbetet"/></label>
        <div className="te-picker-grid">
          <label className="te-field"><span>Mängd (valfritt)</span><input value={customDraft.quantity} onChange={event => setCustomDraft(value => ({ ...value, quantity: event.target.value }))} inputMode="decimal" placeholder="Ange mängd"/></label>
          <label className="te-field"><span>Enhet</span><select value={customDraft.unit} onChange={event => setCustomDraft(value => ({ ...value, unit: event.target.value }))}>{unitOptions.map(unit => <option key={unit}>{unit}</option>)}</select></label>
        </div>
        <label className="te-field"><span>Egen uppskattad tid (timmar)</span><input value={customDraft.ownTime} onChange={event => setCustomDraft(value => ({ ...value, ownTime: event.target.value }))} inputMode="decimal" placeholder="Ange egen tid"/></label>
        <button type="button" className="te-primary" onClick={addCustomLine}><Plus size={16}/> Lägg till egen rad</button>
      </div>}
      <div className="te-work-list">
        <h3 className="te-work-list-title">Dina arbetsmoment</h3>
      {!calculation.lines.length ? <p className="te-empty">Du har inte lagt till några arbetsmoment ännu.</p> : <div className="te-line-list">
        {calculation.lines.map((line, index) => {
          const item = line.item;
          const special = getTimeEstimateSpecialType(item);
          const isUnscheduled = item?.unscheduled;
          const renovationEligible = item && !isUnscheduled && ![10,42,50].includes(item.workArt) && !(item.workArt === 51 && item.point === '101');
          const showQuantity = !(item?.workArt === 51 && item.point === '101');
          return <article className="te-line" key={line.id}>
            <div className="te-line-head">
              <div><span className="te-line-index">ARBETSMOMENT {index + 1}</span><h3>{line.custom ? 'Eget arbetsmoment' : `${item?.workArtName || ''} · ${item?.point || ''}`}</h3><p>{line.custom ? line.description : item?.activity}</p></div>
              <button type="button" className="te-remove" aria-label="Ta bort arbetsmoment" onClick={() => removeLine(line.id)}><Trash2 size={17}/></button>
            </div>
            {line.custom && <label className="te-field"><span>Beskrivning</span><input value={line.description || ''} onChange={event => updateLine(line.id, 'description', event.target.value)}/></label>}
            {!line.custom && <div className="te-source-details"><b>{item?.chapterCode} {item?.chapterName} · Punkt {item?.point}</b>{item?.comment && <p>{item.comment}</p>}{conditionsFor(item).map((condition,index)=><p key={index}>{condition.meaning || condition.text} <small>(PDF s. {condition.pdfPage})</small></p>)}<small>Källa: Ny- och Ombyggnadslistan 2023, Version 2, s. {item?.pdfPage || '–'}.</small></div>}
            {!line.custom && item && !isUnscheduled && <div className="te-reference-rate">
              <label className="te-field"><span>Referenstid per {item.unit} (timmar)</span>
                <input value={line.referenceRateOverride ?? String(item.referenceRate)} onChange={event => updateLine(line.id, 'referenceRateOverride', event.target.value)} inputMode="decimal" aria-label="Justerad referenstid per enhet"/>
              </label>
              <small>Ursprungligt källvärde: {decimal(item.referenceRate)} tim/{item.unit}. Ändringar påverkar bara denna beräkning.</small>
            </div>}
            <div className="te-line-inputs">
              {showQuantity && <label className="te-field te-quantity-field"><span>{item?.workArt === 42 && ['301','302','303','304','305','306'].includes(item.point) ? 'Hela ytans mängd' : 'Ange mängd'}{line.unit || item?.unit ? ` (${line.unit || item.unit})` : ''}</span>
                <input value={line.quantity || ''} onChange={event => updateLine(line.id, 'quantity', event.target.value)} inputMode="decimal" placeholder="0"/>
              </label>}
              <label className="te-field te-own-time"><span>Egen uppskattad tid (timmar)</span><input value={line.ownTime || ''} onChange={event => updateLine(line.id, 'ownTime', event.target.value)} inputMode="decimal" placeholder="Valfritt"/></label>
            </div>
            {isUnscheduled && <div className="te-warning"><Info size={16}/> Referenstid saknas i underlaget. Ange snickarens egen uppskattade tid.</div>}
            {special === 'common-work-percent' && <div className="te-hint">Punkt 101 beräknas som 6 % av övriga kvalificerade referenstimmar i uppskattningen.</div>}
            {special === 'repair-area-share' && <label className="te-field"><span>Andel av hela ytan som behandlas (%)</span><input value={line.treatedPercent || ''} onChange={event => updateLine(line.id, 'treatedPercent', event.target.value)} inputMode="decimal" placeholder="Exempelvis 20"/></label>}
            {special === 'height-addition' && <div className="te-special-fields">
              <label className="te-field"><span>Höjd från arbetsplan till ovankant material (m)</span><input value={line.workHeight || ''} onChange={event => updateLine(line.id, 'workHeight', event.target.value)} inputMode="decimal" placeholder="Ange höjd"/></label>
              <label className="te-check"><input type="checkbox" checked={Boolean(line.heightFromLift)} onChange={event => updateLine(line.id, 'heightFromLift', event.target.checked)}/> Saxlift eller bomlift används (höjdtillägg startar vid 5 m)</label>
            </div>}
            {special === 'concrete-method' && <label className="te-field"><span>Gjutmetod</span><select value={line.concreteMethod || ''} onChange={event => updateLine(line.id, 'concreteMethod', event.target.value)}>
              <option value="">Välj gjutmetod</option><option value="crane">Kran</option><option value="pumpVertical">Vertikal pump</option><option value="pumpHorizontal">Horisontell pump</option><option value="vibCrane">Vibrationsfri betong – kran</option><option value="vibPumpVertical">Vibrationsfri betong – vertikal pump</option><option value="vibPumpHorizontal">Vibrationsfri betong – horisontell pump</option>
            </select></label>}
            {special === 'lift-passages' && <div className="te-special-fields">
              <label className="te-field"><span>Arbetshöjd (m)</span><input value={line.workHeight || ''} onChange={event => updateLine(line.id, 'workHeight', event.target.value)} inputMode="decimal" placeholder="Ange höjd"/></label>
              <label className="te-field"><span>Antal faktiska passager</span><input value={line.passages || ''} onChange={event => updateLine(line.id, 'passages', event.target.value)} inputMode="numeric" placeholder="Antal passager"/></label>
              <label className="te-field"><span>Väggtyp</span><select value={line.wallType || '101'} onChange={event => updateLine(line.id, 'wallType', event.target.value)}><option value="101">Innervägg 101</option><option value="202">Innervägg 202</option><option value="303">Innervägg 303</option></select></label>
              <label className="te-check"><input type="checkbox" checked={line.liftEligible !== false} onChange={event => updateLine(line.id, 'liftEligible', event.target.checked)}/> Liften saknar matarband och särskild arbetsplattform</label>
              <small>Normal maxnivå är 3 passager för väggtyp 101/202 och 5 för 303. Faktiskt antal ska följa arbetsberedningen.</small>
            </div>}
            {special === 'scaffold-area' && <label className="te-check"><input type="checkbox" checked={Boolean(line.roofScaffold)} onChange={event => updateLine(line.id, 'roofScaffold', event.target.checked)}/> Ställning för arbete på tak (minst 5 m²)</label>}
            {special === 'pre-cut' && <label className="te-check"><input type="checkbox" checked={Boolean(line.preCut)} onChange={event => updateLine(line.id, 'preCut', event.target.checked)}/> Materialet levereras färdigkapat och kan monteras direkt utan höjdanpassning (5 % reduktion)</label>}
            {special === 'window-replacement' && <div className="te-special-fields">
              <label className="te-check"><input type="checkbox" checked={Boolean(line.isMainWindowReplacement)} onChange={event => updateLine(line.id, 'isMainWindowReplacement', event.target.checked)}/> Entreprenaden avser huvudsakligen ett större sammanhängande fönsterbyte</label>
              {line.isMainWindowReplacement && <label className="te-field"><span>Totalt antal sammanhängande fönster/fönsterdörrar</span><input value={line.windowContractCount || ''} onChange={event => updateLine(line.id, 'windowContractCount', event.target.value)} inputMode="numeric" placeholder="Antal enheter"/></label>}
            </div>}
            {renovationEligible && <label className="te-check"><input type="checkbox" checked={Boolean(line.isRenovation)} onChange={event => updateLine(line.id, 'isRenovation', event.target.checked)}/> Detta arbetsmoment berörs av ombyggnad (+9 %)</label>}
            {item?.workArt === 30 && <div className="te-warning"><Info size={16}/> Källan anger reduktion vid fler än 50 respektive 100 badrum/toaletter. Denna reduktion är inte automatiserad eftersom tolkningen av nivåerna behöver verifieras.</div>}
            <div className="te-time-pair">
              <div className="te-time-box"><span>Referenstid</span><strong>{line.referenceHours === null ? (isUnscheduled || line.custom ? 'Saknas' : '–') : formatHours(line.referenceHours)}</strong><small>{line.referenceStatus || (line.sourcePage ? `Källa: PDF s. ${line.sourcePage}` : 'Enligt underlaget')}</small></div>
              <div className="te-time-box te-own-box"><span>Egen uppskattad tid</span><strong>{line.ownHours === null ? 'Ej angiven' : formatHours(line.ownHours)}</strong><small>Din egen bedömning · separat från referenstiden</small></div>
            </div>
          </article>;
        })}
      </div>}
      {calculation.notices.map((notice, index) => <div className="te-warning" key={index}><Info size={16}/>{notice}</div>)}
      <div className="te-totals">
        <div><span>Total referenstid</span><strong>{formatHours(calculation.totalReferenceHours)}</strong></div>
        <div><span>Total egen uppskattad tid</span><strong>{formatHours(calculation.totalOwnHours)}</strong></div>
      </div>
      </div>
    </section>

    <section className="te-panel">
      <h2>2. Spara tidsuppskattningen</h2>
      <label className="te-field"><span>Namn på beräkningen (valfritt)</span><input value={estimateTitle} onChange={event => setEstimateTitle(event.target.value)} /></label>
      <div className="save-destination-panel">
        <div className="save-destination-row"><label><span>Spara beräkning</span><input value={estimateTitle} onChange={event => setEstimateTitle(event.target.value)} aria-label="Namn på tidsuppskattningen"/></label><button type="button" className="te-primary" onClick={() => save('saved')} disabled={busy || !lines.length}><Save size={17}/>Spara beräkning</button></div>
        <div className="save-destination-row"><label><span>Spara till projekt</span><select value={projectChoice} onChange={event => setProjectChoice(event.target.value)}><option value="">Välj projekt</option>{projects.map(project => <option key={project.id} value={project.id}>{project.name}</option>)}</select></label><button type="button" className="te-primary" onClick={() => save('project')} disabled={busy || !lines.length || !projectChoice}><Save size={17}/>Spara till projekt</button></div>
        <div className="save-destination-row"><label><span>Skapa nytt projekt</span><input value={newProject.name} onChange={event => setNewProject(value => ({ ...value, name: event.target.value }))} placeholder="Projektnamn"/></label><button type="button" className="te-primary" onClick={() => save('new')} disabled={busy || !lines.length || !newProject.name.trim()}><Plus size={17}/>Skapa projekt och spara</button></div>
      </div>
      <div className="te-actions"><button type="button" className="te-secondary" onClick={exportPdf} disabled={!lines.length}><Printer size={17}/> Visa PDF</button></div>
      {status && <p className="te-success">{status}</p>}
      {error && <p className="te-error">{error}</p>}
    </section>
  </div>;
}
