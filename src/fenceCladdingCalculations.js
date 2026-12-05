/**
 * Beräkningar för stående staket och stående panel med lockläkt.
 * Dessa formler är nya appregler – de kommer inte från originalarbetsboken.
 * Mått anges i meter respektive millimeter. Spill och inköpsavrundning redovisas separat.
 */
const positive = (value, name) => {
  const n = Number(String(value).replace(',', '.'));
  if (!Number.isFinite(n) || n <= 0) throw new Error(`${name} måste vara större än noll.`);
  return n;
};
const nonNegative = (value, name) => {
  const n = Number(String(value).replace(',', '.'));
  if (!Number.isFinite(n) || n < 0) throw new Error(`${name} får inte vara negativt.`);
  return n;
};
const wholePurchase = value => Math.ceil(value - 1e-10);
const round2 = value => Math.round((value + Number.EPSILON) * 100) / 100;
const layoutCount = (runMm, boardMm, gapMm) => {
  if (gapMm >= runMm && runMm > 0) throw new Error('Mellanrummet är orimligt stort i förhållande till sträckan.');
  return Math.max(1, Math.ceil((runMm + gapMm) / (boardMm + gapMm) - 1e-10));
};
const materialLine = (pieces, pieceLengthM, wastePercent, stockLengthM) => {
  const theoreticalLpm = round2(pieces * pieceLengthM);
  const wasteLpm = round2(theoreticalLpm * wastePercent / 100);
  const totalWithWasteLpm = round2(theoreticalLpm + wasteLpm);
  return {
    pieces,
    pieceLengthM,
    theoreticalLpm,
    wasteLpm,
    totalWithWasteLpm,
    stockLengthM,
    recommendedStockLengths: wholePurchase(totalWithWasteLpm / stockLengthM),
  };
};

/**
 * Stående staket: brädorna fördelas över staketets längd.
 * Antalet väljs så att bräda + mellanrum täcker sträckan; eventuell kapning/justering sker vid ändarna.
 */
export function calculateFence({ lengthM, heightM, boardWidthMm, gapMm, stockLengthM, wastePercent = 0 }) {
  const length = positive(lengthM, 'Staketets längd');
  const height = positive(heightM, 'Staketets höjd');
  const width = positive(boardWidthMm, 'Brädans bredd');
  const gap = nonNegative(gapMm, 'Mellanrummet');
  const stock = positive(stockLengthM, 'Längd per inköpsbräda');
  const waste = nonNegative(wastePercent, 'Spill');
  if (waste > 100) throw new Error('Spill kan inte överstiga 100 %.');
  const count = layoutCount(length * 1000, width, gap);
  const coveredWidthMm = count * width + (count - 1) * gap;
  const boards = materialLine(count, height, waste, stock);
  return {
    type: 'fence', lengthM: length, heightM: height, boardWidthMm: width, gapMm: gap,
    boardCount: count, coveredWidthMm, endAdjustmentMm: coveredWidthMm - length * 1000,
    wastePercent: waste, boards,
    formula: 'Antal brädor = avrundning uppåt((staketlängd + mellanrum) / (brädbredd + mellanrum)).',
  };
}

/**
 * Stående lockpanel: panelbrädor sätts med valt mellanrum.
 * En lockläkt räknas för varje skarv mellan två panelbrädor; kantbrädor/ytterhörn redovisas separat.
 */
export function calculateBoardAndBatten({ wallLengthM, wallHeightM, boardWidthMm, gapMm, battenWidthMm, boardStockLengthM, battenStockLengthM, wastePercent = 0 }) {
  const length = positive(wallLengthM, 'Väggens längd');
  const height = positive(wallHeightM, 'Väggens höjd');
  const width = positive(boardWidthMm, 'Panelbrädans bredd');
  const gap = nonNegative(gapMm, 'Mellanrummet');
  const battenWidth = positive(battenWidthMm, 'Lockläktens bredd');
  const boardStock = positive(boardStockLengthM, 'Panelbrädans inköpslängd');
  const battenStock = positive(battenStockLengthM, 'Lockläktens inköpslängd');
  const waste = nonNegative(wastePercent, 'Spill');
  if (waste > 100) throw new Error('Spill kan inte överstiga 100 %.');
  const boardCount = layoutCount(length * 1000, width, gap);
  const jointCount = Math.max(0, boardCount - 1);
  const coveredWidthMm = boardCount * width + (boardCount - 1) * gap;
  return {
    type: 'boardAndBatten', wallLengthM: length, wallHeightM: height,
    boardWidthMm: width, gapMm: gap, battenWidthMm: battenWidth,
    boardCount, jointCount, coveredWidthMm, endAdjustmentMm: coveredWidthMm - length * 1000,
    wastePercent: waste,
    boards: materialLine(boardCount, height, waste, boardStock),
    battens: materialLine(jointCount, height, waste, battenStock),
    formula: 'Panelbrädor fördelas över vägglängden med valt mellanrum. En lockläkt räknas per skarv mellan två panelbrädor.',
  };
}
