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
  if (!widthMm || !heightMm || !Number.isFinite(x) || !Number.isFinite(y) || x < 0 || x > 100 || y < 0 || y > 100) return null;
  return {
    number,
    type: object.kind === 'door' ? 'door' : 'window',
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
