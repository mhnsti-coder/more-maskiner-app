/**
 * Beräkningsmotor för byggkalkylatorn.
 *
 * Princip:
 * - excel: återger arbetsbokens nuvarande beräkningsordning/avrundning.
 * - recommended: separerar teoretisk mängd, spill och faktiskt inköpsantal.
 *
 * Ändra inte källvärden utan att uppdatera källhänvisning och regressionstester.
 */

export const SOURCE_VERSION = 'Hjälpmedel för uträkningar(1).xlsm';

export const MATERIAL_TABLES = {
  ohyvlat: [
    [50, 20], [63, 15.87], [75, 13.33], [100, 10], [115, 8.7],
    [125, 8], [150, 6.67], [175, 5.71], [200, 5], [225, 4.44],
  ],
  hyvlat: [
    [45, 22.22], [58, 17.24], [70, 14.29], [95, 10.53], [110, 9.09],
    [120, 8.33], [145, 6.9], [170, 5.88], [195, 5.13], [220, 4.55],
  ],
  spontat: [
    [60, 16.67], [85, 11.76], [110, 9.09], [135, 7.41], [160, 6.25],
  ],
  panel: [
    ['43 mm', 26.3], ['65 mm', 17.85], ['69 mm', 16.66], ['95 mm', 11.36],
    ['120 mm', 9.09], ['128 mm', 7.81], ['145 mm', 7.4],
  ],
  reglarCc: [
    [200, 5], [300, 3.33], [400, 2.5], [450, 2.22], [500, 2],
    [600, 1.67], [800, 1.25], [1000, 1], [1200, 0.83],
  ],
  massivtTragolv: [
    ['15 x 112', 8.93], ['20 x 136', 7.35], ['20 x 130', 7.7],
    ['20 x 150', 6.7], ['20 x 160', 6.3], ['20 x 180', 5.6],
    ['25 x 175', 5.8], ['27 x 136', 7.35], ['27 x 158', 6.33],
  ],
  golvskruv: [
    ['15 x 112 mm', 15], ['20 x 136 mm', 13], ['27 x 136 mm', 13],
    ['27 x 158 mm', 11], ['30 x 180 mm', 10],
  ],
  skruvPerM2: [
    ['Gips inomhus', 20], ['Hårdgips inomhus', 20], ['Golvgips inomhus', 20],
    ['Minerit inomhus', 20], ['Spån, trä, plyfa inomhus', 20],
    ['Massiva golv inomhus', 16], ['Tak, panel inomhus', 20],
    ['Trall, staket', 30], ['Bryggor, staket mmm', 30],
    ['Gips utvändigt - 20', 20], ['Ytterpanel', 12],
  ],
  markdistanser: [['Speedies', 1.5], ['Markdistans 40/50', 4]],
  skivor: [
    ['900x2400', 2.16], ['900x2500', 2.25], ['900x2700', 2.43],
    ['900x3000', 2.7], ['1200x2400', 2.88], ['1200x2500', 3],
    ['1200x2700', 3.24], ['1200x3000', 3.6],
  ],
  puts: [
    ['Stänkputs', 4], ['Spritputs KKh', 12], ['Spritputs KC', 12],
    ['Sockelstänkputs', 4], ['Sockelspritputs', 12], ['Härdstänkputs', 4], ['Rivputs', 25],
  ],
  skalblock: [
    ['500x150x200', 10, 110, 12, 10], ['500x190x200', 10, 110, 12, 10],
    ['500x250x200', 10, 110, 12, 10], ['500x250x200', 10, 110, 12, 10],
  ],
};

export const BLOCK_TABLES = {
  lattklinker: [
    ['70 x 190 x 590', 8.3, 15, 'Fullfog'], ['90 x 190 x 590', 8.3, 20, 'Fullfog'],
    ['120 x 190 x 590', 8.3, 25, 'Fullfog'], ['150 x 190 x 590', 8.3, 30, 'Fullfog'],
    ['190 x 190 x 590', 8.3, 40, 'Fullfog'], ['190 x 190 x 590', 8.3, 25, 'Sträng'],
    ['250 x 190 x 590', 8.3, 50, 'Fullfog'], ['250 x 190 x 590', 8.3, 30, 'Sträng'],
    ['290 x 190 x 590', 8.3, 60, 'Fullfog'], ['290 x 190 x 590', 8.3, 35, 'Sträng'],
    ['350 x 190 x 590', 8.3, 70, 'Fullfog'], ['350 x 190 x 590', 8.3, 40, 'Sträng'],
  ],
  isolerblock: [
    ['250 x 190 x 600', 8.3, 30, 'Sträng'], ['290 x 190 x 600', 8.3, 35, 'Sträng'],
    ['350 x 190 x 600', 8.3, 40, 'Sträng'], ['400 x 190 x 590', 8.3, 45, 'Sträng'],
  ],
  ergotherm: [
    ['290 x 195 x 600', 8.3, 35, 'Sträng'], ['290 x 190 x 600', 8.3, 40, 'Sträng'],
  ],
  lattbetong: [
    ['50 x 200 x 600', 8, 7, 'Fullfog'], ['100 x 200 x 600', 8, 14, 'Fullfog'],
    ['200 x 200 x 600', 8, 28, 'Fullfog'], ['300 x 200 x 600', 8, 42, 'Fullfog'],
  ],
  betonghalsten: [
    ['100 x 190 x 400', 12.5, 25, 'Fullfog'], ['125 x 190 x 400', 12.5, 30, 'Fullfog'],
    ['150 x 190 x 400', 12.5, 35, 'Fullfog'], ['200 x 190 x 400', 12.5, 50, 'Fullfog'],
    ['250 x 190 x 400', 12.5, 60, 'Fullfog'],
  ],
  tegel: [
    ['120 x 62 x 250 hålsten', 55, 70, 'Fullfog'], ['120 x 62 x 250 massiv', 55, 65, 'Fullfog'],
    ['60 x 62 x 250', 55, 40, 'Fullfog'], ['108 x 54 x 228 dansk', 66, 65, 'Fullfog'],
    ['108 x 54 x 228 dansk massiv', 66, 60, 'Fullfog'],
  ],
  glasbetong: [
    ['80 x 190 x 190', 25, 25, 'Fullfog'], ['120 x 190 x 190', 25, 40, 'Fullfog'],
  ],
};

export const ROOF_TYPES = {
  Betong: { tilesPerM2: 9, tilesPerPallet: 240, ridgePerM: 2.8 },
  Tegel: { tilesPerM2: 11, tilesPerPallet: 288, ridgePerM: 3.5 },
  // Excel jämför text utan skiftlägeskänslighet; rullistans '1-kupigt' matchar formelns '1-Kupigt'.
  '1-kupigt': { tilesPerM2: 13.3, tilesPerPallet: 288, ridgePerM: 3.5 },
};

export const TRALL_LENGTHS_M = [5.4, 4.8, 4.2, 3.6, 3.0];
// Valideringslistor avlästa ur originalarbetsboken.
export const STANDARD_STOCK_LENGTHS_M = [2.5, 3.0, 3.6, 4.2, 4.8, 5.4];
export const ROOF_STOCK_LENGTHS_M = [3.6, 4.2, 4.8, 5.4];
export const TRALL_SCREW = [
  { dimension: '22x95', screwsPerM2: 50, ccMm: 400, packCount: 6000 },
  { dimension: '28x120', screwsPerM2: 32, ccMm: 600, packCount: 3840 },
  { dimension: '34x145', screwsPerM2: 28, ccMm: 600, packCount: 3360 },
];

export function numberValue(value, field = 'värde') {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  const normalized = String(value ?? '').trim().replace(/\s/g, '').replace(',', '.');
  if (!normalized) throw new Error(`Ange ${field}.`);
  const result = Number(normalized);
  if (!Number.isFinite(result)) throw new Error(`${field} måste vara ett giltigt tal.`);
  return result;
}

export function excelRoundUp(value, digits = 0) {
  const factor = 10 ** digits;
  return Math.sign(value) * Math.ceil(Math.abs(value) * factor - Number.EPSILON) / factor;
}

export function ceilToWhole(value) {
  // Neutralize only floating-point noise around an exact integer (e.g. 422.4 / 4.8).
  // Scale epsilon to the magnitude so Excel-style whole-piece rounding is preserved.
  const tolerance = Number.EPSILON * Math.max(1, Math.abs(value));
  return Math.ceil(value - tolerance);
}

function positive(value, name) {
  const n = numberValue(value, name);
  if (n < 0) throw new Error(`${name} kan inte vara negativt.`);
  return n;
}

function requirePositive(value, name) {
  const n = positive(value, name);
  if (n === 0) throw new Error(`${name} måste vara större än noll.`);
  return n;
}

/** Materialåtgång-bladets rad: total lpm och antal brädor avrundat uppåt. */
export function calculateMaterialLinear({ areaM2, lpmPerM2, boardLengthM }) {
  const area = positive(areaM2, 'area');
  const rate = requirePositive(lpmPerM2, 'åtgång per m²');
  const length = requirePositive(boardLengthM, 'brädlängd');
  const theoreticalLpm = area * rate;
  return {
    theoreticalLpm,
    boardLengthM: length,
    boards: ceilToWhole(theoreticalLpm / length),
    purchasedLpm: ceilToWhole(theoreticalLpm / length) * length,
  };
}

/**
 * Virkesåtgång-bladets radlogik, återgiven som Excel gör:
 * - area × lpm/m²
 * - antal längder avrundas uppåt till EN decimal
 * - spill läggs därefter på och avrundas inte till helt stycke
 */
export function calculateVirkesatgangLegacy({ areaM2, lpmPerM2, boardLengthM, wastePercent = 10 }) {
  const area = positive(areaM2, 'area');
  const rate = requirePositive(lpmPerM2, 'åtgång per m²');
  const length = requirePositive(boardLengthM, 'virkeslängd');
  const waste = positive(wastePercent, 'spill');
  const theoreticalLpm = area * rate;
  const baseBoards = excelRoundUp(theoreticalLpm / length, 1);
  return {
    theoreticalLpm,
    baseBoards,
    wastePercent: waste,
    excelResult: baseBoards * (1 + waste / 100),
    recommendedPurchaseCount: ceilToWhole(baseBoards * (1 + waste / 100)),
  };
}

/**
 * Virkesåtgång-bladets regelberäkning (dolda bladet):
 * H = ROUNDUP(G * E + F, 1), I = ROUNDUP(H / F, 0), J = I * (1 + påslag).
 * OBS: Detta skiljer sig från Materialåtgång-bladets enklare c/c-tabell,
 * där ingen extra regellängd läggs till. Appen behåller båda beräkningssätten.
 */
export function calculateWallStudsLegacy({ lengthM, heightM, ccM, studLengthM, isGable = false, wastePercent = 10 }) {
  const wallLength = positive(lengthM, 'vägglängd');
  const wallHeight = positive(heightM, 'vägghöjd');
  const cc = requirePositive(ccM, 'c/c-avstånd');
  const stockLength = requirePositive(studLengthM, 'regellängd');
  const waste = positive(wastePercent, 'spill');
  const areaM2 = wallLength * wallHeight * (isGable ? 0.5 : 1);
  // Praktiskt regelantal: ett c/c-intervall mellan varje regel samt regel i båda ändar.
  // Avrunda antalet intervall uppåt så att slutregeln alltid täcks även vid restmått.
  const standingStudCount = Math.ceil(wallLength / cc - 1e-10) + 1;
  const ccRate = MATERIAL_TABLES.reglarCc.find(([distance]) => Math.abs(distance / 1000 - cc) < 1e-9);
  if (!ccRate) throw new Error('Det valda c/c-avståndet saknas i Excels åtgångstabell.');
  const lpmPerM2 = ccRate[1];
  const theoreticalLpm = areaM2 * lpmPerM2;
  // Källformeln i Virkesåtgång!H4:H13 lägger till en regellängd per ifylld vägg/gavelrad.
  const excelLpm = excelRoundUp(theoreticalLpm + stockLength, 1);
  const baseStudCount = ceilToWhole(excelLpm / stockLength);
  const excelResultWithWaste = baseStudCount * (1 + waste / 100);
  return {
    areaM2, lpmPerM2, theoreticalLpm, excelLpm, baseStudCount,
    standingStudCount,
    excelResultWithWaste,
    recommendedPurchaseCount: ceilToWhole(excelResultWithWaste),
    sourceFormula: 'ROUNDUP(area × lpm/m² + regellängd, 1)',
  };
}



/**
 * Fleryteberäkning från det dolda bladet Virkesåtgång.
 * Stödjer reglar/c-c, spontat, panel, ohyvlat och hyvlat virke.
 * Reglar har ett extra stycklängdspåslag per vägg/gavelrad; övriga grupper har det inte.
 */
export function calculateVirkesSurfaces({ group, surfaces, stockLengthM, wastePercent = 10, materialTables = MATERIAL_TABLES }) {
  const allowedGroups = ['reglarCc', 'spontat', 'panel', 'ohyvlat', 'hyvlat'];
  if (!allowedGroups.includes(group)) throw new Error('Välj en giltig virkesgrupp.');
  if (!Array.isArray(surfaces) || surfaces.length === 0) throw new Error('Lägg till minst en vägg eller gavel.');
  const configuredSurfaces = surfaces.filter(surface => String(surface.lengthM ?? '').trim() !== '' || String(surface.heightM ?? '').trim() !== '');
  if (configuredSurfaces.length === 0) throw new Error('Fyll i måtten för minst en vägg eller gavel.');
  const stockLength = requirePositive(stockLengthM, 'virkeslängd');
  const waste = positive(wastePercent, 'spill');
  const table = materialTables[group];
  const rows = configuredSurfaces.map((surface, index) => {
    const length = requirePositive(surface.lengthM, `längd på yta ${index + 1}`);
    const height = requirePositive(surface.heightM, `höjd på yta ${index + 1}`);
    const selection = surface.selection;
    const normalizeChoice = value => String(value).trim().replace(/\s*mm$/i, '');
    const tableRow = table.find(([key]) => normalizeChoice(key) === normalizeChoice(selection));
    if (!tableRow) throw new Error(`Välj en giltig dimension eller ett c/c-avstånd för ${surface.label || `yta ${index + 1}`}.`);
    const areaM2 = length * height * (surface.isGable ? 0.5 : 1);
    const standingStudCount = group === 'reglarCc'
      ? Math.ceil(length / (Number(tableRow[0]) / 1000) - 1e-10) + 1
      : null;
    const rate = requirePositive(tableRow[1], 'åtgång per m²');
    const theoreticalLpm = areaM2 * rate;
    const excelLpm = group === 'reglarCc'
      ? excelRoundUp(theoreticalLpm + stockLength, 1)
      : theoreticalLpm;
    const excelPieces = group === 'reglarCc'
      ? ceilToWhole(excelLpm / stockLength)
      : excelRoundUp(excelLpm / stockLength, 1);
    const excelWithWaste = excelPieces * (1 + waste / 100);
    return {
      id: surface.id,
      label: surface.label || `Yta ${index + 1}`,
      isGable: Boolean(surface.isGable),
      areaM2,
      selection,
      ratePerM2: rate,
      theoreticalLpm,
      excelLpm,
      excelPieces,
      excelWithWaste,
      standingStudCount,
      recommendedPieces: ceilToWhole(excelWithWaste),
    };
  });
  const totalAreaM2 = rows.reduce((sum, row) => sum + row.areaM2, 0);
  const totalTheoreticalLpm = rows.reduce((sum, row) => sum + row.theoreticalLpm, 0);
  const totalExcelLpm = rows.reduce((sum, row) => sum + row.excelLpm, 0);
  const totalExcelPieces = rows.reduce((sum, row) => sum + row.excelPieces, 0);
  const totalExcelWithWaste = rows.reduce((sum, row) => sum + row.excelWithWaste, 0);
  const totalStandingStuds = group === 'reglarCc'
    ? rows.reduce((sum, row) => sum + row.standingStudCount, 0)
    : null;
  return {
    group,
    stockLengthM: stockLength,
    wastePercent: waste,
    rows,
    totalAreaM2,
    totalTheoreticalLpm,
    totalExcelLpm,
    totalExcelPieces,
    totalExcelWithWaste,
    totalStandingStuds,
    recommendedPurchaseCount: ceilToWhole(totalExcelWithWaste),
    sourceRule: group === 'reglarCc'
      ? 'ROUNDUP(area × lpm/m² + virkeslängd, 1) → ROUNDUP(/ virkeslängd, 0)'
      : 'ROUNDUP((area × lpm/m²) / virkeslängd, 1)',
  };
}

/**
 * Manuellt tillagt kompletteringsvirke. Detta hålls separat från Excels
 * regelåtgång eftersom syll, bärlina och hammarband inte ingår automatiskt.
 */
export function calculateAdditionalTimber(rows = []) {
  if (!Array.isArray(rows)) throw new Error('Kompletterande virke måste anges som rader.');
  const configured = rows.filter(row =>
    [row.label, row.count, row.lengthM].some(value => String(value ?? '').trim() !== '')
  );
  const results = configured.map((row, index) => {
    const label = String(row.label ?? '').trim();
    if (!label) throw new Error(`Ange benämning för kompletterande virke på rad ${index + 1}.`);
    const count = requirePositive(row.count, `antal på kompletteringsrad ${index + 1}`);
    if (!Number.isInteger(count)) throw new Error(`Antalet på kompletteringsrad ${index + 1} måste vara hela stycken.`);
    const lengthM = requirePositive(row.lengthM, `längd på kompletteringsrad ${index + 1}`);
    return { id: row.id, label, count, lengthM, totalLpm: count * lengthM };
  });
  return {
    rows: results,
    totalPieces: results.reduce((sum, row) => sum + row.count, 0),
    totalLpm: results.reduce((sum, row) => sum + row.totalLpm, 0),
  };
}

export function calculateAreaMaterial({ areaM2, ratePerM2, wastePercent = 0, purchaseUnit = 'st' }) {
  const area = positive(areaM2, 'area');
  const rate = requirePositive(ratePerM2, 'åtgång per m²');
  const waste = positive(wastePercent, 'spill');
  const theoretical = area * rate;
  const withWaste = theoretical * (1 + waste / 100);
  return { theoretical, wasteAmount: withWaste - theoretical, withWaste, purchaseCount: ceilToWhole(withWaste), purchaseUnit };
}

/**
 * Materialåtgång-bladet: exakt Excel-utdata plus ett separat inköpsförslag.
 * Excelvärdena behåller källans avrundning (eller avsaknad av avrundning).
 * Spill används endast i rekommendationen och ändrar aldrig facitvärdet.
 */
export function calculateMaterialFromWorkbook({ group, row, areaM2, boardLengthM, wastePercent = 0 }) {
  if (!Array.isArray(row) || row.length < 2) throw new Error('Välj en materialrad.');
  const area = positive(areaM2, 'yta');
  const waste = positive(wastePercent, 'spill');
  const rate = requirePositive(row[1], 'åtgång per m²');
  const withWaste = value => value * (1 + waste / 100);

  const boardGroups = ['ohyvlat', 'hyvlat', 'spontat', 'panel', 'reglarCc'];
  if (boardGroups.includes(group)) {
    const length = requirePositive(boardLengthM, 'brädlängd');
    const excelLpm = area * rate;
    const excelBoards = ceilToWhole(excelLpm / length);
    const recommendedLpm = withWaste(excelLpm);
    return {
      kind: 'boards', excelLpm, excelBoards, boardLengthM: length,
      recommendedLpm, recommendedBoards: ceilToWhole(recommendedLpm / length),
      wastePercent: waste,
    };
  }

  if (group === 'massivtTragolv') {
    const excelLpm = area * rate;
    return { kind: 'linear', excelLpm, recommendedLpm: withWaste(excelLpm), wastePercent: waste };
  }

  if (group === 'skivor') {
    const coverageM2 = rate;
    const excelSheets = ceilToWhole(area / coverageM2);
    return { kind: 'sheets', coverageM2, excelSheets, recommendedSheets: ceilToWhole(withWaste(area) / coverageM2), wastePercent: waste };
  }

  if (group === 'skalblock') {
    const excelBlocks = area * rate;
    return {
      kind: 'skalblock', excelBlocks, recommendedBlocks: ceilToWhole(withWaste(excelBlocks)),
      concreteLitres: area * Number(row[2] || 0),
      verticalRebarLpm: area * Number(row[3] || 0),
      horizontalRebarLpm: area * Number(row[4] || 0),
      wastePercent: waste,
    };
  }

  if (BLOCK_TABLES[group]) {
    const excelBlocks = area * rate;
    return {
      kind: 'blocks', excelBlocks, recommendedBlocks: ceilToWhole(withWaste(excelBlocks)),
      mortarKg: area * Number(row[2] || 0), jointType: row[3], wastePercent: waste,
    };
  }

  if (group === 'puts') {
    const excelKg = area * rate;
    return { kind: 'weight', excelKg, recommendedKg: withWaste(excelKg), wastePercent: waste };
  }

  // Skruv och markdistanser: Excel multiplicerar area × åtgång utan avrundning.
  const excelQuantity = area * rate;
  return {
    kind: 'count', excelQuantity, recommendedCount: ceilToWhole(withWaste(excelQuantity)),
    wastePercent: waste,
  };
}

export function calculateRoof({ roofType = 'Betong', ridgeLengthM, eaveToRidgeM, knownAreaM2, battenLengthM = 4.8, strappingLengthM = 3.6, looseRoofingLengthM = 4.8, roofBoardLengthM = 3.6, roofingMode = 'none', looseRoofingUnit = 'percent', looseRoofingPercent = 100, looseRoofingAreaM2 = 0, roofingBoardsUnit = 'percent', roofingBoardsPercent = 100, roofingBoardsAreaM2: roofingBoardsAreaInputM2 = 0 }) {
  const type = ROOF_TYPES[roofType];
  if (!type) throw new Error('Välj en giltig takpannetyp.');
  if (!['none', 'loose', 'boards', 'both'].includes(roofingMode)) throw new Error('Välj vad som ska göras med råsponten.');
  const hasKnownArea = knownAreaM2 !== undefined && knownAreaM2 !== null && knownAreaM2 !== '';
  const areaM2 = hasKnownArea ? positive(knownAreaM2, 'takarea') : positive(ridgeLengthM, 'nocklängd') * positive(eaveToRidgeM, 'takfot till nock') * 2;
  const ridge = ridgeLengthM !== undefined && ridgeLengthM !== null && ridgeLengthM !== '' ? positive(ridgeLengthM, 'nocklängd') : null;
  const tileCount = ceilToWhole(areaM2 * type.tilesPerM2);
  const palletExact = tileCount / type.tilesPerPallet;
  const ridgeCount = ridge === null ? null : ceilToWhole(ridge * type.ridgePerM);
  const strappingLpm = areaM2 * 1.67;
  const battenLpm = areaM2 * 3;
  const materialArea = (unit, value, name) => {
    if (!['percent', 'area'].includes(unit)) throw new Error(`Välj procent eller m² för ${name}.`);
    const amount = positive(value, unit === 'percent' ? `andel ${name}` : `yta ${name}`);
    if (unit === 'percent' && amount > 100) throw new Error(`Andelen ${name} kan inte överstiga 100 %.`);
    if (unit === 'area' && amount > areaM2) throw new Error(`Ytan för ${name} kan inte överstiga takytan.`);
    return { areaM2: unit === 'percent' ? areaM2 * amount / 100 : amount, percent: unit === 'percent' ? amount : (amount / areaM2) * 100, unit, amount };
  };
  const loose = roofingMode === 'loose' || roofingMode === 'both' ? materialArea(looseRoofingUnit, looseRoofingUnit === 'percent' ? looseRoofingPercent : looseRoofingAreaM2, 'lös råspont') : { areaM2: 0, percent: 0, unit: looseRoofingUnit, amount: 0 };
  const boards = roofingMode === 'boards' || roofingMode === 'both' ? materialArea(roofingBoardsUnit, roofingBoardsUnit === 'percent' ? roofingBoardsPercent : roofingBoardsAreaInputM2, 'råspontluckor') : { areaM2: 0, percent: 0, unit: roofingBoardsUnit, amount: 0 };
  const looseRoofingLpm = ceilToWhole(loose.areaM2 * 11.7);
  const roofBoardCoverage = { 3.6: 1.944, 4.2: 2.268, 4.8: 2.592, 5.4: 2.916 };
  const coverage = roofBoardCoverage[roofBoardLengthM];
  if (roofingMode !== 'none' && roofingMode !== 'loose' && !coverage) throw new Error('Råspontlucka ska vara 3,6, 4,2, 4,8 eller 5,4 m.');
  return {
    areaM2, tilesPerM2: type.tilesPerM2, tileCount, palletsExact: palletExact,
    excelPalletsRounded1: excelRoundUp(palletExact, 1), purchasePallets: ceilToWhole(palletExact), ridgeCount,
    strapping: { totalLpm: strappingLpm, pieces: ceilToWhole(strappingLpm / positive(strappingLengthM, 'ströläktlängd')), pieceLengthM: strappingLengthM },
    batten: { totalLpm: battenLpm, pieces: ceilToWhole(battenLpm / positive(battenLengthM, 'bärläktlängd')), pieceLengthM: battenLengthM },
    looseRoofing: { areaM2: loose.areaM2, percent: loose.percent, unit: loose.unit, amount: loose.amount, totalLpm: looseRoofingLpm, pieces: roofingMode === 'none' || roofingMode === 'boards' ? 0 : ceilToWhole(looseRoofingLpm / positive(looseRoofingLengthM, 'råspontlängd')), pieceLengthM: looseRoofingLengthM },
    roofingBoards: { areaM2: boards.areaM2, percent: boards.percent, unit: boards.unit, amount: boards.amount, pieceLengthM: roofBoardLengthM, pieces: roofingMode === 'none' || roofingMode === 'loose' ? 0 : ceilToWhole(boards.areaM2 / coverage), coverageM2PerPiece: coverage || 0 },
    roofingMode, looseRoofingUnit, looseRoofingPercent: loose.percent, looseRoofingAreaM2: loose.areaM2, roofingBoardsUnit, roofingBoardsPercent: boards.percent, roofingBoardsAreaM2: boards.areaM2,
  };
}

export function calculateTrall({ dimension = '28x120', longSideM, shortSideM, areaM2, wastePercent = 10, boardLengthM, screwTable = TRALL_SCREW }) {
  const selected = screwTable.find((item) => item.dimension === dimension);
  if (!selected) throw new Error('Välj en giltig trall dimension.');
  const width = Number(dimension.split('x')[1]);
  const longSide = requirePositive(longSideM, 'långsida');
  const shortSide = requirePositive(shortSideM, 'kortsida');
  const area = areaM2 === undefined || areaM2 === null || areaM2 === '' ? longSide * shortSide : positive(areaM2, 'area');
  const waste = positive(wastePercent, 'spill');
  if (waste > 100) throw new Error('Spillpåslaget kan inte överstiga 100 %.');
  const boardsPerM = excelRoundUp(1000 / width, 2);
  const rowCount = ceilToWhole(boardsPerM * shortSide);
  const ccMm = selected.ccMm;
  const ccM = ccMm / 1000;
  const supportCount = Math.floor((longSide * 1000 + 1e-7) / ccMm);
  const supports = Array.from({ length: supportCount + 1 }, (_, i) => i * ccM);
  if (Math.abs(supports[supports.length - 1] - longSide) > 0.001) supports.push(longSide);
  const stockLengths = boardLengthM == null || boardLengthM === '' ? [...TRALL_LENGTHS_M] : [Number(boardLengthM)];
  if (stockLengths.some(length => !TRALL_LENGTHS_M.includes(length))) throw new Error('Välj en giltig standardlängd för trallen.');
  const maxStockLength = Math.max(...stockLengths);
  const inventory = [];
  const stockCounts = new Map(stockLengths.map(length => [length, 0]));
  const layoutRows = [];
  let purchasedLpm = 0;
  let reusedPieces = 0;
  const minReusableOffcutM = 0.8;
  const tolerance = 0.0001;
  for (let rowIndex = 0; rowIndex < rowCount; rowIndex += 1) {
    const pieces = [];
    let position = 0;
    let guard = 0;
    while (position < longSide - tolerance && guard++ < 100) {
      const parity = rowIndex % 2;
      // Om en standardbräda räcker över hela raden ska raden läggas obruten.
      // Skarva inte en exakt (eller kortare) rad bara för att skapa spillbitar
      // till senare rader; det kan annars felaktigt göra längre längder "bäst".
      const canCoverWholeRow = stockLengths.some(length => length + tolerance >= longSide);
      const candidates = canCoverWholeRow ? [] : supports.filter((point, index) =>
        point > position + minReusableOffcutM - tolerance &&
        point < longSide - tolerance &&
        index % 2 === parity &&
        point - position <= maxStockLength + tolerance
      );
      let end = canCoverWholeRow ? longSide : (candidates.length ? candidates[candidates.length - 1] : longSide);
      if (position < tolerance && inventory.length) {
        const reusable = inventory.map(item => item.lengthM).sort((a,b)=>a-b)[0];
        const reachable = candidates.filter(point => point - position <= reusable + tolerance);
        if (reachable.length) end = reachable[reachable.length - 1];
      }
      // Vid radstart: kapa ibland första brädan så att restbiten motsvarar
      // nästa rads första möjliga skarvstöd. Då blir spillbiten faktiskt användbar.
      if (position < tolerance && inventory.length === 0 && candidates.length) {
        const nextParity = 1 - parity;
        const nextStartSupport = supports.find((point, index) =>
          point >= minReusableOffcutM - tolerance &&
          point < longSide - tolerance &&
          index % 2 === nextParity
        );
        if (nextStartSupport) {
          const reuseTarget = stockLengths[0] - nextStartSupport;
          const matchingSupport = candidates.find(point => Math.abs((point - position) - reuseTarget) < tolerance);
          if (matchingSupport) end = matchingSupport;
        }
      }
      if (end - position < minReusableOffcutM && position > 0) {
        const later = supports.find(point => point - position >= minReusableOffcutM - tolerance && point - position <= maxStockLength + tolerance);
        end = later ?? longSide;
      }
      const needed = end - position;
      const offcutIndex = inventory.findIndex(item => item.lengthM + tolerance >= needed);
      let sourceLength;
      let reused = false;
      if (offcutIndex >= 0) {
        sourceLength = inventory.splice(offcutIndex, 1)[0].lengthM;
        reused = true;
        reusedPieces += 1;
      } else {
        sourceLength = stockLengths.filter(length => length + tolerance >= needed).sort((a,b)=>a-b)[0];
        if (!sourceLength) throw new Error('Det gick inte att hitta en standardlängd som når nästa bjälke.');
        stockCounts.set(sourceLength, stockCounts.get(sourceLength) + 1);
        purchasedLpm += sourceLength;
      }
      const offcut = Math.max(0, sourceLength - needed);
      if (offcut >= minReusableOffcutM - tolerance) inventory.push({ lengthM: Number(offcut.toFixed(3)), fromRow: rowIndex + 1 });
      pieces.push({
        startM: Number(position.toFixed(3)), endM: Number(end.toFixed(3)),
        cutLengthM: Number(needed.toFixed(3)), sourceLengthM: sourceLength,
        reused, offcutM: Number(offcut.toFixed(3)),
        jointSupportM: end < longSide - tolerance ? Number(end.toFixed(3)) : null,
      });
      position = end;
    }
    layoutRows.push({ row: rowIndex + 1, pieces });
  }
  const baseStockCounts = [...stockCounts.entries()].filter(([,count])=>count>0).map(([boardLengthM,count])=>({boardLengthM,count}));
  // Inköpsantalet ska följa den faktiska kapplanen. Lägg inte på ett generellt
  // procentpåslag som skapar konstgjort spill även när varje rad täcks av en hel bräda.
  const recommendedStockCounts = baseStockCounts.map(row=>({ ...row, purchaseCount: row.count }));
  const totalPurchaseCount = recommendedStockCounts.reduce((sum,row)=>sum+row.purchaseCount,0);
  const totalPurchasedLpm = recommendedStockCounts.reduce((sum,row)=>sum+row.purchaseCount*row.boardLengthM,0);
  const cc = selected.ccMm / 1000;
  const joists = ceilToWhole(longSide / cc + 1);
  return {
    areaM2: area, areaFromDimensionsM2: longSide * shortSide,
    areaMismatch: Math.abs(area - longSide * shortSide) > 0.01,
    boardsPerM, rowCount, rowsByLength: stockLengths.map(boardLengthM=>({boardLengthM,boardCount:stockCounts.get(boardLengthM)||0,totalLpm:(stockCounts.get(boardLengthM)||0)*boardLengthM})),
    recommendedBoardLengthM: boardLengthM ?? null, selectedStockLengthM: boardLengthM ?? null, availableStockLengthsM: stockLengths, baseStockCounts, recommendedStockCounts,
    basePurchasedLpm: purchasedLpm, totalPurchaseCount, totalPurchasedLpm,
    wastePercent: waste, minReusableOffcutM, reusableOffcutsRemaining: inventory.length,
    reusedPieces, layoutRows, supports, joists,
    excelScrews: area * selected.screwsPerM2,
    recommendedScrews: ceilToWhole(area * selected.screwsPerM2),
    dimension, ccMm: selected.ccMm, screwDimension: dimension, screwsPerM2: selected.screwsPerM2,
    joistWidthMm: 45, jointRule: 'Skarvar placeras på bjälkarnas centrumlinje och förskjuts mellan intilliggande rader. Ändstöd förutsätts vid trallens ytterkant.',
  };
}
export function calculateRevealAndTrim({ widthDm, heightDm, count, trimWidthMm = 95, kind = 'window' }) {
  const width = positive(widthDm, 'bredd');
  const height = positive(heightDm, 'höjd');
  const quantity = positive(count, 'antal');
  const trimWidth = positive(trimWidthMm, 'foderbredd');
  if (![95, 120].includes(trimWidth)) throw new Error('Foderbredd ska vara 95 eller 120 mm.');
  let totalDm;
  let trimAllowanceM;
  if (kind === 'window') {
    totalDm = (2 * width + 2 * height) * quantity;
    trimAllowanceM = trimWidth === 95 ? 0.46 : 0.54;
  } else if (kind === 'door') {
    totalDm = (width + 2 * height) * quantity;
    trimAllowanceM = trimWidth === 95 ? 0.23 : 0.27;
  } else {
    throw new Error('Typ ska vara window eller door.');
  }
  const revealLpm = totalDm / 10;
  // Excel lägger på tillägget en gång per ifylld rad, inte per fönster/dörr.
  // Vi visar både exakt Excel-resultat och ett sannolikt inköpsförslag per enhet.
  return {
    totalDm, revealLpm, trimWidthMm: trimWidth,
    excelTrimLpm: revealLpm + trimAllowanceM,
    recommendedTrimLpm: revealLpm + trimAllowanceM * quantity,
    trimAllowanceMPerUnit: trimAllowanceM,
  };
}

/**
 * Flera fönster-/dörrrader enligt Excelbladets rader 5–29.
 * Excel lägger på foderpåslaget en gång per ifylld rad; inköpsförslaget
 * visar även ett alternativ där tillägget räknas per enhet.
 */
export function calculateRevealAndTrimRows({ rows }) {
  if (!Array.isArray(rows) || rows.length === 0) throw new Error('Lägg till minst en fönster- eller dörrrad.');
  if (rows.length > 25) throw new Error('Excelunderlaget har plats för högst 25 rader.');
  const configured = rows.filter((row) => [row.widthDm, row.heightDm, row.count].some((value) => String(value ?? '').trim() !== ''));
  if (configured.length === 0) throw new Error('Fyll i mått och antal på minst en rad.');
  const results = configured.map((row, index) => {
    if ([row.widthDm, row.heightDm, row.count].some((value) => String(value ?? '').trim() === '')) {
      throw new Error(`Fyll i bredd, höjd och antal på rad ${index + 1}.`);
    }
    return {
      id: row.id ?? `trim-${index + 1}`,
      label: row.label || `${row.kind === 'door' ? 'Dörr' : 'Fönster'} ${index + 1}`,
      kind: row.kind || 'window',
      count: positive(row.count, 'antal'),
      ...calculateRevealAndTrim({
        widthDm: row.widthDm,
        heightDm: row.heightDm,
        count: row.count,
        trimWidthMm: row.trimWidthMm,
        kind: row.kind || 'window',
      }),
    };
  });
  return {
    rows: results,
    revealLpm: results.reduce((sum, row) => sum + row.revealLpm, 0),
    excelTrimLpm: results.reduce((sum, row) => sum + row.excelTrimLpm, 0),
    recommendedTrimLpm: results.reduce((sum, row) => sum + row.recommendedTrimLpm, 0),
    windowRows: results.filter((row) => row.kind === 'window').length,
    doorRows: results.filter((row) => row.kind === 'door').length,
  };
}

export function calculateCubicConversion({ thicknessMm, widthMm, pieceLengthM, volumeM3 = 1 }) {
  const thicknessM = requirePositive(thicknessMm, 'tjocklek') / 1000;
  const widthM = requirePositive(widthMm, 'bredd') / 1000;
  const length = requirePositive(pieceLengthM, 'stycklängd');
  const volume = positive(volumeM3, 'kubikmeter');
  const m3PerLpm = thicknessM * widthM;
  const lpmPerM3 = 1 / m3PerLpm;
  const piecesPerM3 = lpmPerM3 / length;
  return { thicknessM, widthM, m3PerLpm, lpmPerM3, piecesPerM3, totalLpm: lpmPerM3 * volume, totalPieces: piecesPerM3 * volume };
}

export function calculatePercent({ amount, percent, mode = 'decrease' }) {
  const base = positive(amount, 'belopp');
  const pct = positive(percent, 'procent');
  if (mode !== 'decrease' && mode !== 'increase') throw new Error('Välj minskning eller ökning.');
  const finalAmount = base * (mode === 'decrease' ? 1 - pct / 100 : 1 + pct / 100);
  return { amount: base, percent: pct, finalAmount, difference: Math.abs(finalAmount - base), mode };
}

export function calculateStructureTimber({ lengths, stockLengthM, wastePercent = 0 }) {
  const stock = positive(stockLengthM, 'virkeslängd');
  const waste = positive(wastePercent ?? 0, 'påslag');
  const definitions = [
    ['syll', 'Syll'],
    ['hammarband', 'Hammarband'],
    ['barlina', 'Bärlina'],
  ];
  const rows = definitions.map(([key, label]) => {
    const lpm = positive(lengths?.[key] ?? 0, label.toLowerCase());
    const withWasteLpm = lpm * (1 + waste / 100);
    return {
      key, label, lpm, withWasteLpm,
      purchaseCount: lpm > 0 ? Math.ceil(withWasteLpm / stock) : 0,
    };
  });
  return {
    rows,
    stockLengthM: stock,
    wastePercent: waste,
    totalLpm: rows.reduce((sum, row) => sum + row.lpm, 0),
    totalPurchaseCount: rows.reduce((sum, row) => sum + row.purchaseCount, 0),
  };
}

export function calculateSupplierComparison(suppliers) {
  if (!Array.isArray(suppliers) || suppliers.length === 0) throw new Error('Lägg till minst en leverantör.');
  const results = suppliers.map((supplier) => {
    const rows = (supplier.rows || []).map((row) => {
      const quantity = positive(row.quantity ?? 0, 'mängd');
      const unitPrice = positive(row.unitPrice ?? 0, 'á-pris');
      const rowFreight = positive(row.freight ?? 0, 'frakt');
      return { ...row, rowFreight, lineTotal: quantity * unitPrice };
    });
    const materialTotal = rows.reduce((sum, row) => sum + row.lineTotal, 0);
    // Excel summerar fraktkolumnen rad för rad (D7:D14 + E7:E14 osv.).
    const freight = rows.reduce((sum, row) => sum + row.rowFreight, 0) + positive(supplier.freight ?? 0, 'frakt');
    return { name: supplier.name, rows, materialTotal, freight, total: materialTotal + freight };
  });
  const lowest = Math.min(...results.map((supplier) => supplier.total));
  return results.map((supplier) => ({ ...supplier, differenceFromLowest: supplier.total - lowest, isLowest: supplier.total === lowest }));
}