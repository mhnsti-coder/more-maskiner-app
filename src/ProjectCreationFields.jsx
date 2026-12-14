export const emptyProjectDraft = () => ({ name: '', project_number: '', start_date: '', customer: '', address: '' });
export const projectLabel = project => project?.project_number
  ? `${project.project_number} – ${project.name}`
  : [project?.name, project?.customer].filter(Boolean).join(' – ');

export default function ProjectCreationFields({ value, onChange, disabled = false }) {
  const update = (key, next) => onChange?.(current => ({ ...current, [key]: next }));
  return <div className="project-creation-fields">
    <label className="project-creation-field"><span>Projektnamn *</span><input required disabled={disabled} value={value?.name || ''} onChange={event => update('name', event.target.value)} placeholder="Projektnamn"/></label>
    <label className="project-creation-field"><span>Projektnummer (frivilligt)</span><input disabled={disabled} value={value?.project_number || ''} onChange={event => update('project_number', event.target.value)} placeholder="Projektnummer"/></label>
    <label className="project-creation-field"><span>Startdatum *</span><input required disabled={disabled} type="date" value={value?.start_date || ''} onChange={event => update('start_date', event.target.value)}/></label>
    <label className="project-creation-field"><span>Kund/arbetsplats</span><input disabled={disabled} value={value?.customer || ''} onChange={event => update('customer', event.target.value)} placeholder="Kund eller arbetsplats"/></label>
    <label className="project-creation-field"><span>Adress</span><input disabled={disabled} value={value?.address || ''} onChange={event => update('address', event.target.value)} placeholder="Adress (frivilligt)"/></label>
  </div>;
}