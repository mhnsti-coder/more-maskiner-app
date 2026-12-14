export function buildProjectWorkMoments(calculations = []) {
  return calculations
    .filter(item => item?.project_id && item?.calculation_type !== 'time_estimate')
    .filter(item => String(item?.title || '').trim())
    .map(item => ({
      id: String(item.id),
      name: String(item.title).trim(),
      label: String(item.title).trim(),
      calculationType: item.calculation_type || '',
      savedCalculationId: item.id,
    }));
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
