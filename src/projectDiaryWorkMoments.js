import { buildCompanyInsightTimeEstimate } from './companyInsightTimeEstimate.js';

const momentKey = line => [
  String(line.category || 'Arbetsmoment').trim(),
  String(line.point || '').trim(),
  String(line.activity || 'Arbetsmoment').trim(),
].join('::');

export function buildProjectWorkMoments(calculations = []) {
  const moments = new Map();
  calculations
    .filter(item => item?.calculation_type === 'time_estimate' && item?.project_id)
    .forEach(item => {
      const summary = buildCompanyInsightTimeEstimate(item.input_values || {}, item.result_values || {});
      summary.lines.forEach(line => {
        const activity = String(line.activity || 'Arbetsmoment').trim();
        const category = String(line.category || 'Arbetsmoment').trim();
        const point = String(line.point || '').trim();
        const id = momentKey({ activity, category, point });
        if (moments.has(id)) return;
        moments.set(id, {
          id,
          name: activity,
          label: activity,
          detail: category + (point ? ' · Punkt ' + point : ''),
          savedCalculationId: item.id,
        });
      });
    });
  return [...moments.values()].sort((a, b) =>
    a.label.localeCompare(b.label, 'sv') || a.detail.localeCompare(b.detail, 'sv')
  );
}

export function buildProjectWorkTimeSummary(rows = []) {
  const people = new Map();
  const moments = new Map();
  let totalHours = 0;
  for (const row of rows) {
    const userId = String(row.user_id || '');
    const personName = String(row.full_name || 'Medarbetare');
    const momentId = String(row.work_moment_id || 'legacy:' + (row.work_moment_name || ''));
    const momentName = String(row.work_moment_name || 'Ej valt arbetsmoment');
    const hours = Number(row.total_hours) || 0;
    totalHours += hours;
    if (!people.has(userId)) people.set(userId, { userId, name: personName, totalHours: 0, moments: new Map() });
    const person = people.get(userId);
    person.totalHours += hours;
    person.moments.set(momentId, {
      id: momentId,
      name: momentName,
      hours: (person.moments.get(momentId)?.hours || 0) + hours,
    });
    moments.set(momentId, {
      id: momentId,
      name: momentName,
      hours: (moments.get(momentId)?.hours || 0) + hours,
    });
  }
  const sortByName = (a, b) => a.name.localeCompare(b.name, 'sv');
  return {
    people: [...people.values()].map(person => ({
      ...person,
      moments: [...person.moments.values()].sort(sortByName),
    })).sort(sortByName),
    moments: [...moments.values()].sort(sortByName),
    totalHours,
  };
}
