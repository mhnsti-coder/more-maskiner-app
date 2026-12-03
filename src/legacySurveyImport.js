export const LEGACY_PHOTO_MAX_BYTES = 20 * 1024 * 1024;
const LEGACY_PHOTO_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']);

export function legacyPhotoDataUrlInfo(dataUrl) {
  const match = /^data:(image\\/[a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/=]+)$/.exec(String(dataUrl || ''));
  if (!match) return null;
  const mimeType = match[1].toLowerCase();
  const estimatedBytes = Math.floor(match[2].length * 3 / 4) - (match[2].endsWith('==') ? 2 : match[2].endsWith('=') ? 1 : 0);
  if (!LEGACY_PHOTO_TYPES.has(mimeType) || estimatedBytes <= 0 || estimatedBytes > LEGACY_PHOTO_MAX_BYTES) return null;
  return { mimeType, estimatedBytes };
}

export function legacyFacadeTag(surveyId, facadeId) {
  return `[BK-LEGACY:${encodeURIComponent(String(surveyId))}:${encodeURIComponent(String(facadeId))}]`;
}

export function legacyDimensionDmToMm(value) {
  const normalized = String(value ?? '').trim().replace(',', '.');
  if (!normalized) return null;
  const dm = Number(normalized);
  if (!Number.isFinite(dm) || dm <= 0) return null;
  const mm = dm * 100;
  return Number.isInteger(mm) ? mm : null;
}

export function legacyOpeningToProjectOpening(object, number) {
  const widthMm = legacyDimensionDmToMm(object?.width);
  const heightMm = legacyDimensionDmToMm(object?.height);
  const x = Number(object?.x);
  const y = Number(object?.y);
  const type = object?.kind === 'door' ? 'door' : object?.kind === 'window' ? 'window' : '';
  if (!type || !widthMm || !heightMm || !Number.isFinite(x) || !Number.isFinite(y) || x < 0 || x > 100 || y < 0 || y > 100) return null;
  return {
    number,
    type,
    widthMm,
    heightMm,
    x,
    y,
    notes: String(object.notes ?? '').trim(),
  };
}

export function legacySurveyImportPlan(survey) {
  if (!survey?.id || !Array.isArray(survey.facades)) throw new Error('Dokumentationen saknar ett giltigt ID eller fasadlista.');
  return survey.facades.map(facade => ({
    facadeId: facade.id,
    name: facade.label || 'Fasad',
    tag: legacyFacadeTag(survey.id, facade.id),
    photo: facade.photo || '',
    openings: (facade.objects || []).map((object, index) => ({
      sourceId: object.id,
      value: legacyOpeningToProjectOpening(object, index + 1),
    })),
  }));
}
