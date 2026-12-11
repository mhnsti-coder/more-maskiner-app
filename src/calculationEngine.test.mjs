import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  calculateMaterialLinear, calculateMaterialFromWorkbook, calculateAdditionalTimber, calculateVirkesatgangLegacy, calculateWallStudsLegacy, calculateVirkesSurfaces,
  calculateRoof, calculateTrall, calculateRevealAndTrim, calculateRevealAndTrimRows, calculateCubicConversion,
  calculatePercent, calculateSupplierComparison, calculateStructureTimber, excelRoundUp, BLOCK_TABLES, MATERIAL_TABLES,
} from './calculationEngine.js';
const workbookTables = JSON.parse(readFileSync(new URL('./sourceWorkbookTables.json', import.meta.url), 'utf8'));

test('Excel ROUNDUP rounds upward to requested decimal precision', () => {
  assert.equal(excelRoundUp(8.341, 2), 8.35);
  assert.equal(excelRoundUp(3.01, 1), 3.1);
});

test('Materialåtgång: lpm and board count match spreadsheet formula pattern', () => {
  const result = calculateMaterialLinear({ areaM2: 10, lpmPerM2: 20, boardLengthM: 3.6 });
  assert.equal(result.theoreticalLpm, 200);
  assert.equal(result.boards, 56);
  assert.equal(result.purchasedLpm, 201.6);
});

test('Virkesåtgång legacy keeps Excel decimal rounding before waste', () => {
  const result = calculateVirkesatgangLegacy({ areaM2: 10, lpmPerM2: 11.36, boardLengthM: 3, wastePercent: 10 });
  assert.equal(result.baseBoards, 37.9);
  assert.ok(Math.abs(result.excelResult - 41.69) < 1e-10);
  assert.equal(result.recommendedPurchaseCount, 42);
});

test('Virkesåtgång reglar includes the extra stock length specified in the hidden Excel sheet', () => {
  const wall = calculateWallStudsLegacy({ lengthM: 4, heightM: 2.4, ccM: 0.6, studLengthM: 2.4 });
  assert.equal(wall.areaM2, 9.6);
  assert.ok(Math.abs(wall.theoreticalLpm - 16.032) < 1e-10);
  assert.equal(wall.excelLpm, 18.5); // ROUNDUP(16.032 + 2.4, 1)
  assert.equal(wall.baseStudCount, 8);
  const gable = calculateWallStudsLegacy({ lengthM: 4, heightM: 2.4, ccM: 0.6, studLengthM: 2.4, isGable: true });
  assert.equal(gable.areaM2, 4.8);
  assert.equal(gable.excelLpm, 10.5); // ROUNDUP(4.8 × 1.67 + 2.4, 1)
  assert.equal(gable.baseStudCount, 5);
});

test('Reglar c/c: two 5 x 2.5 m walls reproduce Excel workbook quantities', () => {
  const result = calculateVirkesSurfaces({
    group: 'reglarCc',
    surfaces: [
      { id: 'w1', label: 'Vägg 1', selection: '600', lengthM: '5', heightM: '2.5' },
      { id: 'w2', label: 'Vägg 2', selection: '600', lengthM: '5', heightM: '2.5' },
    ],
    stockLengthM: '2.5',
    wastePercent: '10',
    materialTables: MATERIAL_TABLES,
  });
  assert.equal(result.totalAreaM2, 25);
  assert.equal(result.rows[0].theoreticalLpm, 20.875);
  assert.equal(result.rows[0].excelLpm, 23.4); // Excel: ROUNDUP(12.5*1.67+2.5, 1)
  assert.equal(result.rows[0].excelPieces, 10); // Excel: ROUNDUP(23.4/2.5, 0)
  assert.equal(result.rows[0].excelWithWaste, 11); // Excel: 10*(1+10%)
  assert.equal(result.totalExcelLpm, 46.8);
  assert.equal(result.totalExcelPieces, 20);
  assert.equal(result.totalExcelWithWaste, 22);
  assert.equal(result.recommendedPurchaseCount, 22);
  // This is a separate geometric estimate; Excel has no corresponding field/formula.
  assert.equal(result.totalStandingStuds, 20);
});

test('Roofing selection none calculates no roofing material', () => {
  const result = calculateRoof({ knownAreaM2: 150, roofingMode: 'none' });
  assert.equal(result.looseRoofing.areaM2, 0);
  assert.equal(result.roofingBoards.areaM2, 0);
  assert.equal(result.looseRoofing.pieces, 0);
  assert.equal(result.roofingBoards.pieces, 0);
});

test('Selecting only loose roofing calculates 100 percent of roof area', () => {
  const result = calculateRoof({ knownAreaM2: 150, roofingMode: 'loose' });
  assert.equal(result.looseRoofing.areaM2, 150);
  assert.equal(result.looseRoofing.percent, 100);
  assert.equal(result.roofingBoards.areaM2, 0);
});

test('Selecting only roof boards calculates 100 percent of roof area', () => {
  const result = calculateRoof({ knownAreaM2: 150, roofingMode: 'boards' });
  assert.equal(result.roofingBoards.areaM2, 150);
  assert.equal(result.roofingBoards.percent, 100);
  assert.equal(result.looseRoofing.areaM2, 0);
});

test('Selecting both roofing materials calculates independent percentages of total roof area', () => {
  const result = calculateRoof({ knownAreaM2: 150, roofingMode: 'both', looseRoofingPercent: 60, roofingBoardsPercent: 60, roofBoardLengthM: 3.6 });
  assert.equal(result.roofingBoards.areaM2, 90);
  assert.equal(result.roofingBoards.percent, 60);
  assert.equal(result.roofingBoards.pieces, 47);
  assert.equal(result.looseRoofing.areaM2, 90);
  assert.equal(result.looseRoofing.percent, 60);
  assert.equal(result.looseRoofing.totalLpm, 1053);
});

test('Roofing percentages cannot exceed 100 percent independently', () => {
  assert.throws(() => calculateRoof({ knownAreaM2: 150, roofingMode: 'both', looseRoofingPercent: 101, roofingBoardsPercent: 60 }), /lös råspont kan inte överstiga 100/);
  assert.throws(() => calculateRoof({ knownAreaM2: 150, roofingMode: 'both', looseRoofingPercent: 60, roofingBoardsPercent: 101 }), /råspontluckor kan inte överstiga 100/);
});

test('Roofing materials can be entered directly in square metres', () => {
  const loose = calculateRoof({ knownAreaM2: 150, roofingMode: 'loose', looseRoofingUnit: 'area', looseRoofingAreaM2: 24 });
  assert.equal(loose.looseRoofing.areaM2, 24);
  assert.equal(loose.looseRoofing.percent, 16);
  const boards = calculateRoof({ knownAreaM2: 150, roofingMode: 'boards', roofingBoardsUnit: 'area', roofingBoardsAreaM2: 35 });
  assert.equal(boards.roofingBoards.areaM2, 35);
  assert.equal(boards.roofingBoards.percent, 100 * 35 / 150);
});

test('Both roofing materials can use different units independently', () => {
  const result = calculateRoof({ knownAreaM2: 150, roofingMode: 'both', looseRoofingUnit: 'percent', looseRoofingPercent: 60, roofingBoardsUnit: 'area', roofingBoardsAreaM2: 25, roofBoardLengthM: 3.6 });
  assert.equal(result.looseRoofing.areaM2, 90);
  assert.equal(result.roofingBoards.areaM2, 25);
  assert.equal(result.roofingBoards.pieces, 13);
});

test('Roofing area input cannot exceed total roof area', () => {
  assert.throws(() => calculateRoof({ knownAreaM2: 150, roofingMode: 'loose', looseRoofingUnit: 'area', looseRoofingAreaM2: 151 }), /Ytan för lös råspont kan inte överstiga takytan/);
  assert.throws(() => calculateRoof({ knownAreaM2: 150, roofingMode: 'both', roofingBoardsUnit: 'area', roofingBoardsAreaM2: 151 }), /Ytan för råspontluckor kan inte överstiga takytan/);
});

test('Roof calculation reproduces 140.8 m² concrete tile example from workbook', () => {
  const result = calculateRoof({ roofType: 'Betong', ridgeLengthM: 16, eaveToRidgeM: 4.4 });
  assert.equal(result.areaM2, 140.8);
  assert.equal(result.tileCount, 1268);
  assert.equal(result.ridgeCount, 45);
  assert.equal(result.strapping.totalLpm, 235.136);
  assert.ok(Math.abs(result.batten.totalLpm - 422.4) < 1e-10);
});

test('Roof accepts known area without ridge length', () => {
  const result = calculateRoof({ roofType: 'Betong', knownAreaM2: 120 });
  assert.equal(result.areaM2, 120);
  assert.equal(result.tileCount, 1080);
  assert.equal(result.ridgeCount, null);
});

test('Trall calculation exposes area mismatch instead of hiding it', () => {
  const result = calculateTrall({ dimension: '28x120', longSideM: 4.35, shortSideM: 46.5, areaM2: 120 });
  assert.ok(Math.abs(result.areaFromDimensionsM2 - 202.275) < 1e-10);
  assert.equal(result.areaMismatch, true);
  assert.equal(result.joists, 9);
  assert.equal(result.excelScrews, 3840);
  assert.equal(result.recommendedScrews, 3840);
});

test('Window and door reveal formulas and trim allowances', () => {
  const window = calculateRevealAndTrim({ widthDm: 12, heightDm: 13, count: 2, trimWidthMm: 95, kind: 'window' });
  assert.equal(window.revealLpm, 10);
  assert.equal(window.trimWidthMm, 95);
  assert.equal(window.excelTrimLpm, 10.46);
  assert.equal(window.recommendedTrimLpm, 10.92);
  const door = calculateRevealAndTrim({ widthDm: 9, heightDm: 21, count: 1, trimWidthMm: 120, kind: 'door' });
  assert.equal(door.revealLpm, 5.1);
  assert.equal(door.trimWidthMm, 120);
  assert.ok(Math.abs(door.excelTrimLpm - 5.37) < 1e-10);
  assert.ok(Math.abs(door.recommendedTrimLpm - 5.37) < 1e-10);
});

test('Cubic conversion matches 45x120 mm section from workbook', () => {
  const result = calculateCubicConversion({ thicknessMm: 45, widthMm: 120, pieceLengthM: 3.6, volumeM3: 4 });
  assert.ok(Math.abs(result.m3PerLpm - 0.0054) < 1e-12);
  assert.ok(Math.abs(result.lpmPerM3 - 185.1851851851852) < 1e-10);
  assert.ok(Math.abs(result.totalLpm - 740.7407407407408) < 1e-9);
});

test('Percentage decrease and increase', () => {
  assert.equal(calculatePercent({ amount: 21000, percent: 35 }).finalAmount, 13650);
  assert.equal(calculatePercent({ amount: 130, percent: 10, mode: 'increase' }).finalAmount, 143);
});

test('Supplier comparison includes freight and difference from cheapest', () => {
  const [a, b] = calculateSupplierComparison([
    { name: 'A', rows: [{ quantity: 10, unitPrice: 100 }], freight: 500 },
    { name: 'B', rows: [{ quantity: 10, unitPrice: 90 }], freight: 700 },
  ]);
  assert.equal(a.total, 1500);
  assert.equal(b.total, 1600);
  assert.equal(a.differenceFromLowest, 0);
  assert.equal(b.differenceFromLowest, 100);
});


test('Materialtabeller include Ergotherm and both source Skalblock rows', () => {
  assert.equal(BLOCK_TABLES.ergotherm.length, 2);
  assert.deepEqual(BLOCK_TABLES.ergotherm[0], ['290 x 195 x 600', 8.3, 35, 'Sträng']);
  assert.equal(MATERIAL_TABLES.skalblock.length, 4);
  assert.deepEqual(MATERIAL_TABLES.skalblock[0], ['500x150x200', 10, 110, 12, 10]);
});


test('Material sheet: reglar c/c uses board length and preserves Excel count separately from waste', () => {
  const row = MATERIAL_TABLES.reglarCc.find(([cc]) => cc === 400);
  const result = calculateMaterialFromWorkbook({ group: 'reglarCc', row, areaM2: 10, boardLengthM: 3, wastePercent: 10 });
  assert.equal(result.excelLpm, 25);
  assert.equal(result.excelBoards, 9);
  assert.ok(Math.abs(result.recommendedLpm - 27.5) < 1e-10);
  assert.equal(result.recommendedBoards, 10);
});

test('Material sheet: solid wood floor returns linear metres, not board count', () => {
  const row = MATERIAL_TABLES.massivtTragolv.find(([dimension]) => dimension === '15 x 112');
  const result = calculateMaterialFromWorkbook({ group: 'massivtTragolv', row, areaM2: 10, wastePercent: 5 });
  assert.equal(result.excelLpm, 89.3);
  assert.ok(Math.abs(result.recommendedLpm - 93.765) < 1e-10);
});

test('Material sheet: blocks preserve raw Excel quantities and show whole-unit purchase separately', () => {
  const row = BLOCK_TABLES.lattklinker.find(([format]) => format === '70 x 190 x 590');
  const result = calculateMaterialFromWorkbook({ group: 'lattklinker', row, areaM2: 10, wastePercent: 10 });
  assert.equal(result.excelBlocks, 83);
  assert.equal(result.mortarKg, 150);
  assert.equal(result.recommendedBlocks, 92);
});

test('Material sheet: gypsum board count follows area divided by sheet coverage', () => {
  const row = MATERIAL_TABLES.skivor.find(([format]) => format === '900x2400');
  const result = calculateMaterialFromWorkbook({ group: 'skivor', row, areaM2: 10, wastePercent: 10 });
  assert.equal(result.excelSheets, 5);
  assert.equal(result.recommendedSheets, 6);
});

test('Material sheet: screw quantities preserve Excel decimals before purchase rounding', () => {
  const row = MATERIAL_TABLES.skruvPerM2.find(([name]) => name === 'Ytterpanel');
  const result = calculateMaterialFromWorkbook({ group: 'skruvPerM2', row, areaM2: 2.5, wastePercent: 0 });
  assert.equal(result.excelQuantity, 30);
  assert.equal(result.recommendedCount, 30);
});


test('Supplier comparison sums freight from each article row, as the workbook total formulas do', () => {
  const [supplier] = calculateSupplierComparison([{
    name: 'Moelven',
    rows: [
      { article: 'Ribb', quantity: 3310, unitPrice: 44.04, freight: 1500 },
      { article: 'Duk', quantity: 220, unitPrice: 96.3, freight: 2500 },
    ],
  }]);
  assert.equal(supplier.materialTotal, 166958.4);
  assert.equal(supplier.freight, 4000);
  assert.equal(supplier.total, 170958.4);
});


test('Trall calculates rows, mixed stock lengths, supports and screw quantity', () => {
  const result = calculateTrall({ dimension: '28x120', longSideM: 4.35, shortSideM: 3, areaM2: 120 });
  assert.equal(result.boardsPerM, 8.34);
  assert.equal(result.rowCount, 26);
  assert.ok(result.baseStockCounts.length > 0);
  assert.ok(result.recommendedStockCounts.every(row => row.purchaseCount >= row.count));
  assert.equal(result.joists, 9);
  assert.equal(result.ccMm, 600);
  assert.equal(result.screwsPerM2, 32);
  assert.equal(result.areaMismatch, true);
  assert.ok(result.layoutRows.every(row => row.pieces.at(-1).endM === 4.35));
});

test('Trall single-length calculation keeps purchase rows on the selected standard length', () => {
  const result = calculateTrall({ dimension: '28x120', longSideM: 4.35, shortSideM: 3, boardLengthM: 4.2 });
  assert.equal(result.selectedStockLengthM, 4.2);
  assert.ok(result.recommendedStockCounts.length > 0);
  assert.ok(result.recommendedStockCounts.every(row => row.boardLengthM === 4.2));
});

test('Trall dimension selection keeps the workbook screw and c/c table linked', () => {
  const expected = [
    ['22x95', 400, 50],
    ['28x120', 600, 32],
    ['34x145', 600, 28],
  ];
  for (const [dimension, ccMm, screwsPerM2] of expected) {
    const result = calculateTrall({ dimension, longSideM: 4, shortSideM: 3 });
    assert.equal(result.ccMm, ccMm);
    assert.equal(result.screwsPerM2, screwsPerM2);
    assert.equal(result.joists, Math.ceil(4 / (ccMm / 1000) + 1));
    assert.equal(result.excelScrews, 12 * screwsPerM2);
  }
});

test('Trall screws preserve the exact Excel quantity and separate whole-unit purchase', () => {
  const result = calculateTrall({ dimension: '28x120', longSideM: 4, shortSideM: 3, areaM2: 10.01 });
  assert.equal(result.excelScrews, 320.32);
  assert.equal(result.recommendedScrews, 321);
});


test('All 19 material and block tables match normalized values from the uploaded workbook', () => {
  assert.deepEqual(MATERIAL_TABLES, workbookTables.materials);
  assert.deepEqual(BLOCK_TABLES, workbookTables.blocks);
});


test('Multi-surface Virkesåtgång reproduces the reglar formula with one added stock length per wall', () => {
  const result = calculateVirkesSurfaces({
    group: 'reglarCc', stockLengthM: 2.4, wastePercent: 10,
    surfaces: [
      { id: 'a', label: 'Vägg 1', selection: 600, lengthM: 4, heightM: 2.4 },
      { id: 'b', label: 'Gavel 1', selection: 600, lengthM: 4, heightM: 2.4, isGable: true },
    ],
  });
  assert.equal(result.rows[0].excelLpm, 18.5);
  assert.equal(result.rows[0].excelPieces, 8);
  assert.equal(result.rows[1].areaM2, 4.8);
  assert.equal(result.rows[1].excelLpm, 10.5);
  assert.equal(result.rows[1].excelPieces, 5);
  assert.equal(result.recommendedPurchaseCount, 15);
});

test('Multi-surface panel calculation preserves Excel decimal ROUNDUP and gable half-area', () => {
  const result = calculateVirkesSurfaces({
    group: 'panel', stockLengthM: 3, wastePercent: 10,
    surfaces: [{ id: 'p1', label: 'Vägg 1', selection: 95, lengthM: 4, heightM: 2, isGable: false }],
  });
  assert.equal(result.totalAreaM2, 8);
  assert.ok(Math.abs(result.rows[0].excelLpm - 90.88) < 1e-10);
  assert.equal(result.rows[0].excelPieces, 30.3);
  assert.ok(Math.abs(result.rows[0].excelWithWaste - 33.33) < 1e-10);
  assert.equal(result.recommendedPurchaseCount, 34);
});


test('Multi-surface Virkesåtgång rejects a partly entered wall instead of silently omitting a dimension', () => {
  assert.throws(() => calculateVirkesSurfaces({
    group: 'ohyvlat', stockLengthM: 3,
    surfaces: [{ id: 'x', selection: 100, lengthM: 4, heightM: '' }],
  }), /höjd på yta 1/);
});

test('Stående reglar: c/c-intervall plus one extra end stud (4.2 m / 600 mm = 8)', () => {
  const result = calculateVirkesSurfaces({
    group: 'reglarCc', stockLengthM: 3, wastePercent: 0,
    surfaces: [{ id: 'w1', label: 'Vägg 4,2 m', selection: 600, lengthM: 4.2, heightM: 2.4 }],
  });
  assert.equal(result.rows[0].standingStudCount, 8);
  assert.equal(result.totalStandingStuds, 8);
});

test('Stående reglar: a non-even wall length still includes an end stud after the last full c/c interval', () => {
  const result = calculateVirkesSurfaces({
    group: 'reglarCc', stockLengthM: 3, wastePercent: 0,
    surfaces: [{ id: 'w2', label: 'Vägg 4,3 m', selection: 600, lengthM: 4.3, heightM: 2.4 }],
  });
  assert.equal(result.rows[0].standingStudCount, 9);
});

test('Gable stud count uses the wall width and still includes both end studs', () => {
  const result = calculateVirkesSurfaces({
    group: 'reglarCc', stockLengthM: 3, wastePercent: 0,
    surfaces: [{ id: 'g1', label: 'Gavel', selection: 600, lengthM: 4.2, heightM: 2.4, isGable: true }],
  });
  assert.equal(result.rows[0].standingStudCount, 8);
  assert.equal(result.rows[0].areaM2, 5.04);
});


test('Smyg/foder supports multiple Excel rows and keeps Excel allowance separate from per-unit purchase allowance', () => {
  const result = calculateRevealAndTrimRows({ rows: [
    { id: 'w1', kind: 'window', widthDm: 12, heightDm: 13, count: 2, trimWidthMm: 95 },
    { id: 'd1', kind: 'door', widthDm: 9, heightDm: 21, count: 1, trimWidthMm: 120 },
  ] });
  assert.equal(result.rows.length, 2);
  assert.equal(result.revealLpm, 15.1);
  assert.deepEqual(result.rows.map(row => row.trimWidthMm), [95, 120]);
  assert.ok(Math.abs(result.excelTrimLpm - 15.83) < 1e-10);
  assert.ok(Math.abs(result.recommendedTrimLpm - 16.29) < 1e-10);
});

test('Smyg/foder rejects a partly completed row rather than silently ignoring it', () => {
  assert.throws(() => calculateRevealAndTrimRows({ rows: [
    { kind: 'window', widthDm: 12, heightDm: '', count: 2, trimWidthMm: 95 },
  ] }), /Fyll i bredd, höjd och antal/);
});
test('Syll, hammarband and bärlina calculate separate purchase counts with stock length and waste', () => {
  const result = calculateStructureTimber({
    lengths: { syll: 26, hammarband: 16, barlina: 16 },
    stockLengthM: 4.8,
    wastePercent: 10,
  });
  assert.deepEqual(result.rows.map(row => [row.key, row.lpm, row.withWasteLpm, row.purchaseCount]), [
    ['syll', 26, 28.6, 6],
    ['hammarband', 16, 17.6, 4],
    ['barlina', 16, 17.6, 4],
  ]);
  assert.equal(result.totalLpm, 58);
  assert.equal(result.totalPurchaseCount, 14);
});

test('Structure timber with no selected length does not suggest a purchase', () => {
  const result = calculateStructureTimber({
    lengths: { syll: 0, hammarband: 8, barlina: 0 },
    stockLengthM: 4.8,
    wastePercent: 0,
  });
  assert.deepEqual(result.rows.map(row => row.purchaseCount), [0, 2, 0]);
});

test('Manually added supplementary timber stays separate and totals pieces and linear metres', () => {
  const result = calculateAdditionalTimber([
    { id: 'sill', label: 'Syll', count: 4, lengthM: 4.8 },
    { id: 'top', label: 'Hammarband', count: 2, lengthM: 4.8 },
  ]);
  assert.equal(result.totalPieces, 6);
  assert.ok(Math.abs(result.totalLpm - 28.8) < 1e-10);
  assert.deepEqual(result.rows.map(row => row.label), ['Syll', 'Hammarband']);
});

test('Supplementary timber rejects incomplete rows and fractional piece counts', () => {
  assert.throws(() => calculateAdditionalTimber([{ label: 'Syll', count: 2, lengthM: '' }]), /längd på kompletteringsrad 1/);
  assert.throws(() => calculateAdditionalTimber([{ label: 'Syll', count: 1.5, lengthM: 4.8 }]), /hela stycken/);
});

test('Roof calculation reproduces all dimension-based material quantities from the original workbook', () => {
  const result = calculateRoof({
    roofType: 'Betong',
    ridgeLengthM: 16,
    eaveToRidgeM: 4.4,
    roofingMode: 'both',
    looseRoofingPercent: 100,
    roofingBoardsPercent: 100,
    strappingLengthM: 3.6,
    battenLengthM: 4.8,
    looseRoofingLengthM: 4.8,
    roofBoardLengthM: 3.6,
  });
  assert.equal(result.areaM2, 140.8);
  assert.equal(result.tileCount, 1268);
  assert.equal(result.excelPalletsRounded1, 5.3);
  assert.equal(result.ridgeCount, 45);
  assert.equal(result.strapping.totalLpm, 235.136);
  assert.equal(result.strapping.pieces, 66);
  assert.equal(result.batten.totalLpm, 422.40000000000003);
  assert.equal(result.batten.pieces, 88);
  assert.equal(result.looseRoofing.totalLpm, 1648);
  assert.equal(result.looseRoofing.pieces, 344);
  assert.equal(result.roofingBoards.pieces, 73);
});

test('Roof calculation reproduces the area-only workbook example including manually supplied ridge length', () => {
  const result = calculateRoof({
    roofType: 'Betong',
    knownAreaM2: 120,
    ridgeLengthM: 15,
    roofingMode: 'both',
    looseRoofingPercent: 100,
    roofingBoardsPercent: 100,
    strappingLengthM: 4.8,
    battenLengthM: 4.8,
    looseRoofingLengthM: 4.8,
    roofBoardLengthM: 3.6,
  });
  assert.equal(result.areaM2, 120);
  assert.equal(result.tileCount, 1080);
  assert.equal(result.excelPalletsRounded1, 4.5);
  assert.equal(result.ridgeCount, 42);
  assert.equal(result.strapping.totalLpm, 200.39999999999998);
  assert.equal(result.strapping.pieces, 42);
  assert.equal(result.batten.totalLpm, 360);
  assert.equal(result.batten.pieces, 75);
  assert.equal(result.looseRoofing.totalLpm, 1404);
  assert.equal(result.looseRoofing.pieces, 293);
  assert.equal(result.roofingBoards.pieces, 62);
});

test('Material sheet: putty preserves Excel kilograms and calculates a separate purchase suggestion', () => {
  const row = MATERIAL_TABLES.puts.find(([name]) => name === 'Stänkputs');
  const result = calculateMaterialFromWorkbook({ group: 'puts', row, areaM2: 10, wastePercent: 10 });
  assert.equal(result.excelKg, 40);
  assert.equal(result.recommendedKg, 44);
});

test('Material sheet: ground spacers preserve the workbook quantity and round the purchase suggestion up', () => {
  const row = MATERIAL_TABLES.markdistanser.find(([name]) => name === 'Speedies');
  const result = calculateMaterialFromWorkbook({ group: 'markdistanser', row, areaM2: 10, wastePercent: 10 });
  assert.equal(result.excelQuantity, 15);
  assert.equal(result.recommendedCount, 17);
});

test('Material sheet: Skalblock reproduces concrete and reinforcement quantities from workbook rates', () => {
  const row = MATERIAL_TABLES.skalblock[0];
  const result = calculateMaterialFromWorkbook({ group: 'skalblock', row, areaM2: 10, wastePercent: 10 });
  assert.equal(result.excelBlocks, 100);
  assert.equal(result.recommendedBlocks, 110);
  assert.equal(result.concreteLitres, 1100);
  assert.equal(result.verticalRebarLpm, 120);
  assert.equal(result.horizontalRebarLpm, 100);
});

test('Trall: exakt standardlängd för hela raden ger en obruten bräda per rad och noll spill', () => {
  const exact = calculateTrall({ dimension: '28x120', longSideM: 3, shortSideM: 1, boardLengthM: 3 });
  assert.equal(exact.rowCount, 9);
  assert.equal(exact.totalPurchaseCount, 9);
  assert.equal(exact.totalPurchasedLpm, 27);
  assert.equal(exact.reusedPieces, 0);
  assert.ok(exact.layoutRows.every(row =>
    row.pieces.length === 1 &&
    row.pieces[0].startM === 0 &&
    row.pieces[0].endM === 3 &&
    row.pieces[0].cutLengthM === 3 &&
    row.pieces[0].offcutM === 0
  ));

  const longer = calculateTrall({ dimension: '28x120', longSideM: 3, shortSideM: 1, boardLengthM: 4.8 });
  assert.equal(longer.totalPurchaseCount, 9);
  assert.ok(Math.abs(longer.totalPurchasedLpm - 43.2) < 1e-10);
  assert.equal(longer.layoutRows.every(row => row.pieces.length === 1 && row.pieces[0].cutLengthM === 3), true);
  assert.ok(longer.totalPurchasedLpm > exact.totalPurchasedLpm);
});

test('Trallens kapplan använder spillbitar, skarvstöd och separat spillpåslag', () => {
  const result = calculateTrall({ dimension: '28x120', longSideM: 8, shortSideM: 3 });
  assert.equal(result.wastePercent, 10);
  assert.equal(result.minReusableOffcutM, 0.8);
  assert.equal(result.rowCount, 26);
  assert.ok(result.recommendedStockCounts.length > 0);
  assert.ok(result.layoutRows.length === result.rowCount);
  for (const row of result.layoutRows) {
    for (const piece of row.pieces) {
      assert.ok(piece.cutLengthM > 0);
      if (piece.jointSupportM !== null) {
        assert.ok(result.supports.some(support => Math.abs(support - piece.jointSupportM) < 0.001));
      }
    }
  }
  const noWaste = calculateTrall({ dimension: '28x120', longSideM: 8, shortSideM: 3, wastePercent: 0 });
  assert.equal(noWaste.wastePercent, 0);
  assert.equal(noWaste.totalPurchaseCount, noWaste.baseStockCounts.reduce((sum,row)=>sum+row.count,0));
  assert.ok(result.reusedPieces > 0, 'spillbit från föregående rad ska återanvändas');
});


test('Trall jämför fem standardlängder och använder endast vald längd', () => {
  const lengths = [5.4, 4.8, 4.2, 3.6, 3.0];
  const results = lengths.map(boardLengthM => calculateTrall({
    dimension: '28x120', longSideM: 8, shortSideM: 3, boardLengthM,
  }));
  for (const result of results) {
    assert.deepEqual(result.availableStockLengthsM, [result.selectedStockLengthM]);
    assert.ok(result.baseStockCounts.every(row => row.boardLengthM === result.selectedStockLengthM));
    assert.equal(result.layoutRows.length, result.rowCount);
  }
  assert.throws(() => calculateTrall({
    dimension: '28x120', longSideM: 8, shortSideM: 3, boardLengthM: 2.4,
  }), /giltig standardlängd/);
});
