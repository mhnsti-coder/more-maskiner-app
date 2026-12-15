import React from 'react';
export const emptyProjectDraft = () => ({ name: '', project_number: '', start_date: '', planned_end_date: '', customer: '' });
export const projectLabel = project => project?.project_number
  ? `${project.project_number} – ${project.name}`
  : [project?.name, project?.customer].filter(Boolean).join(' – ');

export default function ProjectCreationFields({ value, onChange, disabled = false }) {
  const update = (key, next) => onChange?.(current => ({ ...current, [key]: next }));
  return <div className="project-creation-fields">
    <label className="project-creation-field"><span>Projektnamn *</span><input required disabled={disabled} value={value?.name || ''} onChange={event => update('name', event.target.value)} placeholder="Projektnamn"/></label>
    <label className="project-creation-field"><span>Märkning (frivilligt)</span><input disabled={disabled} value={value?.project_number || ''} onChange={event => update('project_number', event.target.value)} placeholder="Märkning"/></label>
    <label className="project-creation-field"><span>Startdatum *</span><input required disabled={disabled} type="date" value={value?.start_date || ''} onChange={event => update('start_date', event.target.value)}/></label>
    <label className="project-creation-field"><span>Planerat slutdatum</span><input disabled={disabled} type="date" min={value?.start_date || undefined} value={value?.planned_end_date || ''} onChange={event => update('planned_end_date', event.target.value)}/></label>
    <label className="project-creation-field"><span>Kund/arbetsplats</span><input disabled={disabled} value={value?.customer || ''} onChange={event => update('customer', event.target.value)} placeholder="Kund eller arbetsplats"/></label>
  </div>;
}