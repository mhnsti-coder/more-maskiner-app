import React from 'react';
import { Save, FolderOpen, Plus, FileText, ChevronDown, Check } from 'lucide-react';
import ProjectCreationFields, { projectLabel } from './ProjectCreationFields.jsx';

export default function SaveDestinationPanel({
  name = '', onNameChange, marking = '', onMarkingChange, projects = [], projectId = '', onProjectChange,
  newProject = {}, onNewProjectChange, onSaveCalculation, onSaveToProject,
  onCreateProject, onShowPdf, busy = false, canSave = true, status = '', error = '',
}) {
  const canCreate = Boolean(newProject?.name?.trim() && newProject?.start_date);\n  const selectableProjects = projects.filter(project => ['planned', 'active'].includes(project.status));\n  const selectedProject = selectableProjects.find(project => project.id === projectId);
  return <div className="save-destination-panel">
    <div className="save-destination-row">
      <label><span>Namn på beräkningen (valfritt)</span><input value={name} onChange={event => onNameChange?.(event.target.value)} placeholder="Namn på beräkningen"/></label>
      <button type="button" className="primary-btn" onClick={onSaveCalculation} disabled={busy || !canSave}><Save size={16}/>Spara beräkning</button>
    </div>
    <div className="save-destination-row">
      <label><span>Märkning (frivillig – för fakturering)</span><input value={marking} onChange={event => onMarkingChange?.(event.target.value)} placeholder="Kan vara samma som projektnamnet" disabled={busy}/></label>
    </div>
    <div className="save-destination-row">
      <label><span>Spara till projekt</span>
        <details className="save-project-picker">
          <summary className={selectedProject?'has-selection':''} aria-disabled={busy}>
            <span>{selectedProject?<><span className={`save-project-status-dot ${selectedProject.status}`}/><span className="save-project-selected-status">{selectedProject.status==='planned'?'Planerad':'Aktiv'}</span><span className="save-project-selected-name">{projectLabel(selectedProject)}</span></>:'Välj projekt'}</span>
            <ChevronDown size={17}/>
          </summary>
          <div className="save-project-options">
            {selectableProjects.length===0?<p>Inga planerade eller aktiva projekt.</p>:selectableProjects.map(project=><button type="button" key={project.id} className={`save-project-option ${project.status}${project.id===projectId?' selected':''}`} disabled={busy} onClick={event=>{onProjectChange?.(project.id);event.currentTarget.closest('details')?.removeAttribute('open')}}>
              <span className={`save-project-status-badge ${project.status}`}>{project.status==='planned'?'Planerad':'Aktiv'}</span>
              <span className="save-project-option-name">{projectLabel(project)}</span>
              {project.id===projectId&&<Check size={17}/>}
            </button>)}
          </div>
        </details>
      </label>
      <button type="button" className="primary-btn" onClick={onSaveToProject} disabled={busy || !canSave || !projectId}><FolderOpen size={16}/>Spara till projekt</button>
    </div>
    <div className="save-destination-create">
      <div className="save-destination-create-heading"><Plus size={16}/><b>Skapa nytt projekt</b></div>
      <ProjectCreationFields value={newProject} onChange={onNewProjectChange} disabled={busy}/>
      <button type="button" className="primary-btn" onClick={onCreateProject} disabled={busy || !canSave || !canCreate}><Plus size={16}/>Skapa projekt och spara</button>
    </div>
    {status && <p className="project-save-status" role="status">{status}</p>}
    {error && <p className="status-message" role="status">{error}</p>}
    <div className="pdf-action-row"><button type="button" className="primary-btn" onClick={onShowPdf} disabled={busy || !canSave}><FileText size={17}/>Visa PDF</button></div>
  </div>;
}