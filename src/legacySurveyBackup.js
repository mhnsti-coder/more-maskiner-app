export const LEGACY_SURVEY_BACKUP_FORMAT = 'byggkalk-opening-surveys';
export const LEGACY_SURVEY_BACKUP_VERSION = 1;

export function createLegacySurveyBackup(surveys = []) {
  if (!Array.isArray(surveys)) throw new Error('Dokumentationsarkivet har ett ogiltigt format.');
  return {
    format: LEGACY_SURVEY_BACKUP_FORMAT,
    version: LEGACY_SURVEY_BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    surveyCount: surveys.length,
    surveys: surveys.map(survey => ({
      ...survey,
      facades: (survey.facades || []).map(facade => ({
        ...facade,
        objects: (facade.objects || []).map(object => ({ ...object })),
      })),
    })),
  };
}

export function serializeLegacySurveyBackup(surveys) {
  return JSON.stringify(createLegacySurveyBackup(surveys), null, 2);
}
