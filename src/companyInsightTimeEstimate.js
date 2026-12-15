import { calculateTimeEstimate } from './timeEstimateEngine.js';

const numeric = value => value === '' || value === null || value === undefined ? null : Number(String(value).replace(',', '.'));
const hours = value => {
  if (!Number.isFinite(value)) return 'Ej beräknad';
  const totalMinutes = Math.round(Math.abs(value) * 60);
  return Math.floor(totalMinutes / 60) + ' tim ' + (totalMinutes % 60) + ' min';
};
const quantity = (value, unit) => {
  const parsed = numeric(value);
  if (parsed === null || !Number.isFinite(parsed)) return 'Mängd saknas';
  return new Intl.NumberFormat('sv-SE', { maximumFractionDigits: 3 }).format(parsed) + (unit ? ' ' + unit : '');
};

export function buildCompanyInsightTimeEstimate(inputValues = {}, resultValues = {}) {
  const inputLines = Array.isArray(inputValues?.lines) ? inputValues.lines : [];
  const calculated = calculateTimeEstimate(inputLines);
  const savedLines = Array.isArray(resultValues?.lines) ? resultValues.lines : calculated.lines;
  const lines = savedLines.map((line, index) => {
    const source = inputLines[index] || {};
    const ownHours = numeric(line.ownHours ?? source.ownTime);
    return {
      id: String(index),
      activity: line.activity || source.description || 'Arbetsmoment',
      category: line.workArtName || (source.custom ? 'Eget arbetsmoment' : 'Arbetsmoment'),
      point: line.item?.point || '',
      quantity: quantity(source.quantity ?? line.quantity, source.unit || line.unit || ''),
      referenceHours: Number.isFinite(line.referenceHours) ? line.referenceHours : null,
      ownHours: ownHours !== null && ownHours >= 0 ? ownHours : null,
      referenceStatus: line.referenceStatus || '',
    };
  });
  const referenceTotal = numeric(resultValues?.totalReferenceHours) ?? calculated.totalReferenceHours;
  const ownTotal = numeric(resultValues?.totalOwnHours) ?? calculated.totalOwnHours;
  const estimatedTotal = lines.reduce((total, line) => {
    const selectedHours = line.ownHours !== null ? line.ownHours : line.referenceHours;
    return total + (Number.isFinite(selectedHours) ? selectedHours : 0);
  }, 0);
  return { lines, referenceTotal, ownTotal, estimatedTotal, missingReferenceCount: calculated.missingReferenceCount };
}

export { hours as formatCompanyInsightHours };
