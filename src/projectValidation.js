export function createProjectDraft({ name, customer = '', address = '', notes = '' } = {}) {
  return {
    name: String(name ?? '').trim(),
    customer: String(customer ?? '').trim(),
    address: String(address ?? '').trim(),
    notes: String(notes ?? '').trim(),
  };
}

export function validateOpening(input = {}) {
  const type = input.type === 'door' ? 'door' : input.type === 'window' ? 'window' : '';
  const widthMm = Number(input.widthMm);
  const heightMm = Number(input.heightMm);
  const number = Number(input.number);
  const x = Number(input.x);
  const y = Number(input.y);
  const errors = [];
  if (!type) errors.push('Välj fönster eller dörr.');
  if (!Number.isInteger(number) || number < 1) errors.push('Ange ett giltigt löpnummer.');
  if (!Number.isInteger(widthMm) || widthMm <= 0) errors.push('Ange modulbredd i hela millimeter.');
  if (!Number.isInteger(heightMm) || heightMm <= 0) errors.push('Ange modulhöjd i hela millimeter.');
  if (!Number.isFinite(x) || x < 0 || x > 100) errors.push('Markeringens X-position är ogiltig.');
  if (!Number.isFinite(y) || y < 0 || y > 100) errors.push('Markeringens Y-position är ogiltig.');
  return { valid: errors.length === 0, errors, value: errors.length ? null : {
    ...input, type, number, widthMm, heightMm, x, y, notes: String(input.notes ?? '').trim(),
  }};
}
