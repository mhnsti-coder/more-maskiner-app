/**
 * Adapter mellan public.build_material_rules och kalkylatorns befintliga tabellformat.
 * Håller datakällan separat från beräkningsmotorn: inga formler eller avrundningar ändras här.
 */
import { MATERIAL_TABLES, TRALL_SCREW } from './calculationEngine.js';

const CATEGORY_TO_TABLE = {
  virke_ohyvlat: 'ohyvlat',
  virke_hyvlat: 'hyvlat',
  spontat_virke: 'spontat',
  panel: 'panel',
  reglar_cc: 'reglarCc',
  golvskruv: 'golvskruv',
  skruv: 'skruvPerM2',
};

const DISPLAY_ALIASES = {
  'Bryggor, staket m.m.': 'Bryggor, staket mmm',
  'Gips utvändigt': 'Gips utvändigt - 20',
};

const normalizeDimension = value => String(value ?? '').replace(/\s+/g, '').replace(/mm$/i, '').toLowerCase();

function rowForMaterialRule(rule) {
  const key = CATEGORY_TO_TABLE[rule.category];
  if (!key) return null;
  if (key === 'ohyvlat' || key === 'hyvlat' || key === 'reglarCc') {
    const dimension = Number.parseFloat(String(rule.dimension || '').replace(/^c\/c\s*/i, '').replace(',', '.'));
    return Number.isFinite(dimension) ? [dimension, Number(rule.rate)] : null;
  }
  if (key === 'spontat') {
    const width = Number.parseFloat(String(rule.dimension || '').replace(',', '.'));
    return Number.isFinite(width) ? [width, Number(rule.rate)] : null;
  }
  if (key === 'panel' || key === 'golvskruv') {
    return [rule.dimension, Number(rule.rate)];
  }
  const label = DISPLAY_ALIASES[rule.item_name] || rule.item_name;
  return [label, Number(rule.rate)];
}

/**
 * Returns complete compatible tables: database-backed categories replace only their
 * matching static tables; categories absent from the database remain unchanged.
 */
export function adaptMaterialRules(rows, {
  fallbackMaterialTables = MATERIAL_TABLES,
  fallbackTrallScrew = TRALL_SCREW,
} = {}) {
  if (!Array.isArray(rows)) throw new Error('Materialreglerna måste vara en lista.');
  const grouped = new Map();
  const trallRows = [];

  for (const rule of rows.filter(item => item?.is_active !== false)) {
    if (rule.category === 'trallskruv') {
      const match = fallbackTrallScrew.find(item => normalizeDimension(item.dimension) === normalizeDimension(rule.dimension));
      if (!match) continue;
      trallRows.push({
        ...match,
        screwsPerM2: Number(rule.rate),
        ccMm: Number(rule.details?.cc_mm ?? match.ccMm),
      });
      continue;
    }
    const tableKey = CATEGORY_TO_TABLE[rule.category];
    if (!tableKey) continue;
    const row = rowForMaterialRule(rule);
    if (!row || !Number.isFinite(row[1])) continue;
    if (!grouped.has(tableKey)) grouped.set(tableKey, []);
    grouped.get(tableKey).push({ sortOrder: Number(rule.sort_order ?? 0), row });
  }

  const materialTables = { ...fallbackMaterialTables };
  for (const [key, values] of grouped) {
    materialTables[key] = values
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map(item => item.row);
  }

  const trallScrew = trallRows.length
    ? trallRows.sort((a, b) => fallbackTrallScrew.findIndex(x => x.dimension === a.dimension) - fallbackTrallScrew.findIndex(x => x.dimension === b.dimension))
    : fallbackTrallScrew;

  return {
    materialTables,
    trallScrew,
    loadedRuleCount: rows.filter(item => item?.is_active !== false).length,
    databaseCategories: [...new Set(rows.filter(item => item?.is_active !== false).map(item => item.category))].sort(),
  };
}
