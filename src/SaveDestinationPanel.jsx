import React from 'react';
import { Save, FolderOpen, Plus, FileText } from 'lucide-react';

export default function SaveDestinationPanel({
  name = '', onNameChange, projects = [], projectId = '', onProjectChange,
  newProjectName = '', onNewProjectNameChange, onSaveCalculation, onSaveToProject,
  onCreateProject, onShowPdf, busy = false, canSave = true, status = '', error = '',
}) {
  return <div className="save-destination-panel">
    <div className="save-destination-row">
      <label><span>Namn på beräkningen (valfritt)</span><input value={name} onChange={event => onNameChange?.(event.target.value)} placeholder="Namn på beräkningen"/></label>
      <button type="button" className="primary-btn" onClick={onSaveCalculation} disabled={busy || !canSave}><Save size={16}/>Spara beräkning</button>
    </div>
    <div className="save-destination-row">
      <label><span>Spara till projekt</span><select value={projectId} onChange={event => onProjectChange?.(event.target.value)} disabled={busy}><option value="">Välj projekt</option>{projects.map(project => <option key={project.id} value={project.id}>{project.name}</option>)}</select></label>
      <button type="button" className="primary-btn" onClick={onSaveToProject} disabled={busy || !canSave || !projectId}><FolderOpen size={16}/>Spara till projekt</button>
    </div>
    <div className="save-destination-row">
      <label><span>Skapa nytt projekt</span><input value={newProjectName} onChange={event => onNewProjectNameChange?.(event.target.value)} placeholder="Projektnamn"/></label>
      <button type="button" className="primary-btn" onClick={onCreateProject} disabled={busy || !canSave || !newProjectName.trim()}><Plus size={16}/>Skapa projekt och spara</button>
    </div>
    {status && <p className="project-save-status" role="status">{status}</p>}
    {error && <p className="status-message" role="status">{error}</p>}
    <div className="pdf-action-row"><button type="button" className="primary-btn" onClick={onShowPdf} disabled={busy || !canSave}><FileText size={17}/>Visa PDF</button></div>
  </div>;
}
