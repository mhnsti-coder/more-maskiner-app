import React from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { projectLabel } from './ProjectCreationFields.jsx';

const statusText = status => status === 'planned' ? 'Planerad' : status === 'active' ? 'Aktiv' : ['completed','archived'].includes(status) ? 'Avslutad' : 'Status saknas';

export default function ProjectStatusPicker({
  projects = [], value = '', onChange, placeholder = 'Välj projekt',
  includeAll = false, allLabel = 'Alla projekt', includeCompleted = true,
  disabled = false, className = '',
}) {
  const available = projects.filter(project => includeCompleted || !['completed','archived'].includes(project.status));
  const selected = available.find(project => project.id === value);
  const isAll = includeAll && value === 'all';
  const choose = (next, event) => {
    onChange?.(next);
    event.currentTarget.closest('details')?.removeAttribute('open');
  };
  return <details className={`save-project-picker ${className}`}>
    <summary className={selected || isAll ? 'has-selection' : ''} aria-disabled={disabled}>
      <span>{selected ? <>
        <span className={`save-project-status-badge ${selected.status}`}>{statusText(selected.status)}</span>
        <span className="save-project-selected-name">{projectLabel(selected)}</span>
      </> : isAll ? allLabel : placeholder}</span>
      <ChevronDown size={17}/>
    </summary>
    <div className="save-project-options">
      {includeAll && <button type="button" className={`save-project-option${isAll?' selected':''}`} disabled={disabled} onClick={event=>choose('all',event)}>
        <span className="save-project-option-name">{allLabel}</span>{isAll&&<Check size={17}/>}
      </button>}
      {available.length===0 ? <p>Inga projekt att välja.</p> : available.map(project=><button type="button" key={project.id} className={`save-project-option ${project.status}${project.id===value?' selected':''}`} disabled={disabled} onClick={event=>choose(project.id,event)}>
        <span className={`save-project-status-badge ${project.status}`}>{statusText(project.status)}</span>
        <span className="save-project-option-name">{projectLabel(project)}</span>
        {project.id===value&&<Check size={17}/>}
      </button>)}
    </div>
  </details>;
}
