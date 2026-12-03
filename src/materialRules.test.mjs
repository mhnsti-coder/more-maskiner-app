import test from 'node:test';
import assert from 'node:assert/strict';
import { MATERIAL_TABLES, TRALL_SCREW } from './calculationEngine.js';
import { adaptMaterialRules } from './materialRules.js';

const row = (category, item_name, dimension, rate, sort_order = 1, details = {}) => ({
  category, item_name, dimension, rate, sort_order, details, is_active: true,
});

test('Database rules map to the existing calculation table format', () => {
  const result = adaptMaterialRules([
    row('virke_ohyvlat', 'Ohyvlat virke', '50 mm', '20.0000'),
    row('virke_hyvlat', 'Hyvlat virke', '45 mm', '22.2200'),
    row('spontat_virke', 'Spontat virke', '60 mm täckande bredd', '16.6700'),
    row('panel', 'Panel', '43 mm', '26.3000'),
    row('reglar_cc', 'Reglar, ströläkt och bärläkt', 'c/c 200 mm', '5.0000'),
    row('golvskruv', 'Golvskruv', '15 x 112 mm', '15.0000'),
    row('skruv', 'Bryggor, staket m.m.', null, '30.0000'),
  ]);

  assert.deepEqual(result.materialTables.ohyvlat, [[50, 20]]);
  assert.deepEqual(result.materialTables.hyvlat, [[45, 22.22]]);
  assert.deepEqual(result.materialTables.spontat, [['60 mm täckande bredd', 16.67]]);
  assert.deepEqual(result.materialTables.panel, [['43 mm', 26.3]]);
  assert.deepEqual(result.materialTables.reglarCc, [[200, 5]]);
  assert.deepEqual(result.materialTables.golvskruv, [['Golvskruv', 15]]);
  assert.deepEqual(result.materialTables.skruvPerM2, [['Bryggor, staket mmm', 30]]);
});

test('Trall screw rules update screw rate and c/c without changing dimensions or pack sizes', () => {
  const result = adaptMaterialRules([
    row('trallskruv', 'Trallskruv', '28 x 120 mm', '32.0000', 20, { cc_mm: 600 }),
  ]);
  assert.deepEqual(result.trallScrew, [{
    ...TRALL_SCREW[1],
    screwsPerM2: 32,
    ccMm: 600,
  }]);
});

test('Categories absent from database retain the original workbook tables', () => {
  const result = adaptMaterialRules([
    row('panel', 'Panel', '43 mm', '26.3000'),
  ]);
  assert.deepEqual(result.materialTables.massivtTragolv, MATERIAL_TABLES.massivtTragolv);
  assert.deepEqual(result.materialTables.skivor, MATERIAL_TABLES.skivor);
  assert.deepEqual(result.materialTables.puts, MATERIAL_TABLES.puts);
  assert.deepEqual(result.materialTables.markdistanser, MATERIAL_TABLES.markdistanser);
  assert.deepEqual(result.trallScrew, TRALL_SCREW);
});

test('Inactive database rules are ignored', () => {
  const result = adaptMaterialRules([
    { ...row('panel', 'Panel', '43 mm', '26.3'), is_active: false },
  ]);
  assert.deepEqual(result.materialTables.panel, MATERIAL_TABLES.panel);
  assert.equal(result.loadedRuleCount, 0);
});

test('Database rows are sorted by sort_order before being used in dropdowns', () => {
  const result = adaptMaterialRules([
    row('panel', 'Panel', '95 mm', '11.36', 40),
    row('panel', 'Panel', '43 mm', '26.3', 10),
  ]);
  assert.deepEqual(result.materialTables.panel, [['43 mm', 26.3], ['95 mm', 11.36]]);
});
