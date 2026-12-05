import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateFence, calculateBoardAndBatten } from './fenceCladdingCalculations.js';

test('Staket: 10 m with 95 mm boards and 20 mm gaps', () => {
  const r = calculateFence({ lengthM: 10, heightM: 1.8, boardWidthMm: 95, gapMm: 20, stockLengthM: 4.8, wastePercent: 10 });
  assert.equal(r.boardCount, 88);
  assert.equal(r.coveredWidthMm, 10100);
  assert.equal(r.endAdjustmentMm, 100);
  assert.equal(r.boards.theoreticalLpm, 158.4);
  assert.equal(r.boards.wasteLpm, 15.84);
  assert.equal(r.boards.recommendedStockLengths, 37);
});

test('Panel med lockläkt: panel boards and joint battens are separate', () => {
  const r = calculateBoardAndBatten({ wallLengthM: 8, wallHeightM: 2.4, boardWidthMm: 95, gapMm: 25, battenWidthMm: 45, boardStockLengthM: 4.8, battenStockLengthM: 4.8, wastePercent: 5 });
  assert.equal(r.boardCount, 67);
  assert.equal(r.jointCount, 66);
  assert.equal(r.boards.theoreticalLpm, 160.8);
  assert.equal(r.battens.theoreticalLpm, 158.4);
  assert.equal(r.boards.recommendedStockLengths, 36);
  assert.equal(r.battens.recommendedStockLengths, 35);
});

test('Fence and cladding reject invalid dimensions and negative gaps', () => {
  assert.throws(() => calculateFence({ lengthM: 0, heightM: 1.8, boardWidthMm: 95, gapMm: 20, stockLengthM: 4.8 }), /större än noll/);
  assert.throws(() => calculateBoardAndBatten({ wallLengthM: 8, wallHeightM: 2.4, boardWidthMm: 95, gapMm: -2, battenWidthMm: 45, boardStockLengthM: 4.8, battenStockLengthM: 4.8 }), /får inte vara negativt/);
});
