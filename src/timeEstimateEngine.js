import { TIME_ESTIMATE_DATA } from './timeEstimateData.js';

const byId = new Map([...TIME_ESTIMATE_DATA.items, ...TIME_ESTIMATE_DATA.unscheduled].map(item => [item.id, item]));
const heightPoints = new Set(['20-701','21-201','22-501','23-501','24-501','27-201','28-701','30-401']);
const preCutPoints = new Set(['23-001','23-002','23-003','23-005','23-006','23-007']);
const number = value => {
  if (value === '' || value === null || value === undefined) return null;
  const parsed = Number(String(value).replace(',', '.'));
  return Number.isFinite(parsed) ? parsed : null;
};
const round = value => Math.round((value + Number.EPSILON) * 1000) / 1000;

export function parseOwnTime(value) {
  if (value === '' || value === null || value === undefined) return null;
  const text = String(value).trim();
  const match = text.match(/^(\\d+):([0-5]\\d)$/);
  if (match) return Number(match[1]) + Number(match[2]) / 60;
  const parsed = number(text);
  return parsed !== null && parsed >= 0 ? parsed : null;
}

export function formatTimeHoursAndMinutes(value) {
  if (!Number.isFinite(Number(value))) return '–';
  const totalMinutes = Math.round(Math.abs(Number(value)) * 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return hours + ' tim ' + minutes + ' min';
}
const pointKey = item => `${item.workArt}-${String(item.point).replace(/^0+(?=\d)/, '')}`;

function concreteFactor(item, method) {
  const group = item.chapterCode;
  const isFoundation = group === '18:0';
  const isWall = group === '18:1';
  const isColumn = group === '18:2';
  const isSlab = group === '18:3';
  const isStair = group === '18:4';
  if (!['18:0','18:1','18:2','18:3','18:4'].includes(group)) return 1;
  if (!method) return null;
  const pump = method.includes('pump');
  const vertical = method.endsWith('Vertical');
  const horizontal = method.endsWith('Horizontal');
  const vibrationFree = method.startsWith('vib');
  if (isStair) return vibrationFree ? 0.9 : 1;
  if (isWall || isColumn) return vibrationFree ? (pump ? 0.85 : 0.9) : 1;
  if (isFoundation || isSlab) {
    if (vibrationFree) return pump ? (vertical ? 0.72 : 0.85) : 0.9;
    return pump && vertical ? 0.85 : 1;
  }
  return 1;
}

function heightSteps(height, liftStart) {
  const start = liftStart ? 5 : 2.8;
  if (height <= start) return 0;
  const firstEnd = Math.min(height, 9.8);
  const first = firstEnd > start ? Math.ceil(firstEnd - start) : 0;
  const later = height > 9.8 ? Math.ceil((height - 9.8) / 2) : 0;
  return first + later;
}

function calculateBaseLine(line, item) {
  if (line.custom) return { hours: null, status: 'Eget arbetsmoment – ingen referenstid.' };
  if (!item) return { hours: null, status: 'Arbetsmomentet saknar referens i datakatalogen.' };
  if (item.unscheduled || item.referenceRate === null || !Number.isFinite(item.referenceRate)) {
    return { hours: null, status: 'Referenstid saknas i underlaget.' };
  }

  const art = item.workArt;
  const point = String(item.point).replace(/^0+(?=\d)/, '');
  const key = `${art}-${point}`;
  const quantity = number(line.quantity);
  const referenceRate = number(line.referenceRateOverride) ?? item.referenceRate;

  if (art === 51 && point === '101') {
    return { hours: null, status: 'Beräknas som 6 % av övriga kvalificerade referenstimmar.' , percentageBase: true };
  }

  if (art === 42 && ['301','302','303','304','305','306'].includes(point)) {
    const percent = number(line.treatedPercent);
    if (quantity === null || quantity <= 0 || percent === null || percent <= 0 || percent > 100) {
      return { hours: null, status: 'Ange hela ytans mängd och hur stor andel som behandlas.' };
    }
    if ((point === '305' || point === '306') && percent > 75) {
      const linkedPoint = point === '305' ? '602' : '603';
      const linked = TIME_ESTIMATE_DATA.items.find(candidate => candidate.workArt === 18 && candidate.point === linkedPoint);
      if (!linked) return { hours: null, status: 'Källans hänvisade mätregel saknas i datakatalogen.' };
      return { hours: quantity * linked.referenceRate, status: `Över 75 %: beräknat enligt arbetsart 18 punkt ${linkedPoint} (PDF s. ${linked.pdfPage}).` };
    }
    return { hours: quantity * referenceRate * (percent / 100), status: 'Beräknat på hela ytan och behandlad andel enligt kommentaren.' };
  }

  if (art === 36 && point === '110') {
    if (line.liftEligible === false) return { hours: 0, status: 'Ingen ersättning enligt källvillkoret för vald lift.' };
    const height = number(line.workHeight);
    const passages = number(line.passages);
    if (quantity === null || quantity <= 0 || height === null || passages === null || passages <= 0) {
      return { hours: null, status: 'Ange nettoyta, arbetshöjd och faktiskt antal passager.' };
    }
    if (height <= 2.8) return { hours: 0, status: 'Ersättning enligt punkten utgår först över 2,80 m.' };
    const max = line.wallType === '303' ? 5 : 3;
    const note = passages > max ? `Kontrollera arbetsberedningen: normal maxnivå är ${max} passager för vald väggtyp.` : 'Faktiska passager enligt arbetsberedningen.';
    return { hours: quantity * referenceRate * passages, status: note };
  }

  if (heightPoints.has(key)) {
    const height = number(line.workHeight);
    if (quantity === null || quantity <= 0 || height === null) {
      return { hours: null, status: 'Ange kvalificerad nettoyta och höjd från arbetsplan till ovankant material.' };
    }
    const steps = heightSteps(height, Boolean(line.heightFromLift));
    return { hours: quantity * referenceRate * steps, status: `${steps} påbörjade höjdsteg enligt källregeln.` };
  }

  if (quantity === null || quantity <= 0) return { hours: null, status: 'Ange mängd för att beräkna referenstiden.' };

  let measuredQuantity = quantity;
  if (art === 23 && item.unit === 'm') measuredQuantity = Math.max(1, quantity);
  if (art === 36 && ['001','002','003'].includes(point) && line.roofScaffold) measuredQuantity = Math.max(5, quantity);

  let hours = referenceRate * measuredQuantity;
  if (art === 18 && item.unit === 'm³') {
    const factor = concreteFactor(item, line.concreteMethod);
    if (factor === null) return { hours: null, status: 'Välj gjutmetod för att beräkna rätt metodfaktor.' };
    hours *= factor;
  }
  return { hours, status: measuredQuantity !== quantity ? `Källans minimimått tillämpat: ${measuredQuantity} ${item.unit}.` : '' };
}

function applySourceAdjustments(hours, line, item) {
  if (!Number.isFinite(hours) || !item) return hours;
  const art = item.workArt;
  const point = String(item.point).replace(/^0+(?=\d)/, '');
  if (line.isRenovation && ![10,42,50].includes(art) && !(art === 51 && point === '101')) hours *= 1.09;
  if (line.preCut) {
    if (preCutPoints.has(`${art}-${String(item.point).padStart(3,'0')}`)) hours *= 0.95;
    if (art === 24 && ['038','039','040','041','042','043'].includes(String(item.point).padStart(3,'0'))) hours *= 0.95;
    if (art === 25 && item.chapterCode === '25:5') hours *= 0.95;
  }
  if (art === 50 && line.isMainWindowReplacement) {
    const count = number(line.windowContractCount) || 0;
    if (count > 1000) hours *= 0.95;
    else if (count > 600) hours *= 0.975;
  }
  return hours;
}

export function calculateTimeEstimate(lines = []) {
  const baseRows = lines.map(line => {
    const item = line.custom ? null : byId.get(line.itemId);
    const calculated = calculateBaseLine(line, item);
    const hours = calculated.hours === null ? null : round(applySourceAdjustments(calculated.hours, line, item));
    return {
      ...line,
      item,
      referenceHours: hours,
      ownHours: parseOwnTime(line.ownTime),
      referenceStatus: calculated.status || '',
      sourcePage: item?.pdfPage || null,
      referenceRate: item ? (number(line.referenceRateOverride) ?? item.referenceRate ?? null) : null,
      sourceReferenceRate: item?.referenceRate ?? null,
      unit: line.custom ? line.unit : item?.unit || '',
      activity: line.custom ? line.description : item?.activity || 'Arbetsmoment',
      workArtName: item?.workArtName || 'Eget arbetsmoment',
    };
  });

  const eligibleBase = baseRows.reduce((sum, row) => {
    if (row.item?.workArt === 51 || row.item?.unscheduled || row.custom || row.referenceHours === null) return sum;
    return sum + row.referenceHours;
  }, 0);

  const calculatedRows = baseRows.map(row => {
    if (row.item?.workArt === 51 && String(row.item.point).replace(/^0+(?=\d)/, '') === '101') {
      return { ...row, referenceHours: round(eligibleBase * 0.06), referenceStatus: eligibleBase > 0 ? '6 % av övriga kvalificerade uppmätta referenstimmar.' : 'Lägg till andra arbetsmoment för att beräkna 6 %-basen.' };
    }
    return row;
  });

  const totalReferenceHours = round(calculatedRows.reduce((sum, row) => sum + (Number.isFinite(row.referenceHours) ? row.referenceHours : 0), 0));
  const totalOwnHours = round(calculatedRows.reduce((sum, row) => sum + (Number.isFinite(row.ownHours) ? row.ownHours : 0), 0));
  const totalEstimatedHours = round(calculatedRows.reduce((sum, row) => {
    const selectedHours = Number.isFinite(row.ownHours) ? row.ownHours : row.referenceHours;
    return sum + (Number.isFinite(selectedHours) ? selectedHours : 0);
  }, 0));
  const notices = [];
  if (calculatedRows.some(row => row.item?.workArt === 30)) {
    notices.push('Reduktionen för fler än 50/100 badrum eller toaletter är inte automatiserad eftersom källans nivåtolkning inte är fastställd. Ingen reduktion har lagts på.');
  }
  return {
    lines: calculatedRows,
    totalReferenceHours,
    totalOwnHours,
    totalEstimatedHours,
    missingReferenceCount: calculatedRows.filter(row => row.referenceHours === null).length,
    notices,
  };
}

export function findTimeEstimateItem(itemId) {
  return byId.get(itemId) || null;
}

export function getTimeEstimateSpecialType(item) {
  if (!item) return 'custom';
  const point = String(item.point).replace(/^0+(?=\d)/, '');
  const key = `${item.workArt}-${point}`;
  if (item.workArt === 51 && point === '101') return 'common-work-percent';
  if (item.workArt === 42 && ['301','302','303','304','305','306'].includes(point)) return 'repair-area-share';
  if (item.workArt === 36 && point === '110') return 'lift-passages';
  if (heightPoints.has(key)) return 'height-addition';
  if (item.workArt === 18 && item.unit === 'm³' && ['18:0','18:1','18:2','18:3','18:4'].includes(item.chapterCode)) return 'concrete-method';
  if (item.workArt === 36 && ['001','002','003'].includes(point)) return 'scaffold-area';
  if (preCutPoints.has(key) || (item.workArt === 24 && ['038','039','040','041','042','043'].includes(String(item.point).padStart(3,'0'))) || (item.workArt === 25 && item.chapterCode === '25:5')) return 'pre-cut';
  if (item.workArt === 50) return 'window-replacement';
  if (![10,42,50].includes(item.workArt) && !(item.workArt === 51 && point === '101')) return 'renovation-eligible';
  return 'standard';
}
