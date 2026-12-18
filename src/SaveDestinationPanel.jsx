import React from 'react';
import { Save, FolderOpen, FileText } from 'lucide-react';
import ProjectStatusPicker from './ProjectStatusPicker.jsx';

export default function SaveDestinationPanel({
  name = '', onNameChange, projects = [], projectId = '', onProjectChange,
  onSaveCalculation, onSaveToProject, onShowPdf, busy = false, canSave = true, status = '', error = '',
}) {
  return <div className="save-destination-panel">
    <div className="save-destination-row">
      <label><span>Spara till projekt</span>
        <ProjectStatusPicker projects={projects} value={projectId} onChange={onProjectChange} placeholder="Välj projekt" includeCompleted={false} disabled={busy}/>
      </label>
    </div>
    <div className="save-destination-row">
      <label><span>Namn på beräkningen (valfritt)</span><input value={name} onChange={event => onNameChange?.(event.target.value)} placeholder="Namn på beräkningen"/></label>
    </div>
    {projectId ? (
      <div className="project-save-action-row">
        <button type="button" className="primary-btn" onClick={onSaveToProject} disabled={busy || !canSave}><FolderOpen size={16}/>Spara till projekt</button>
      </div>
    ) : (
      <div className="save-destination-row">
        <button type="button" className="primary-btn" onClick={onSaveCalculation} disabled={busy || !canSave}><Save size={16}/>Spara beräkning</button>
      </div>
    )}
    {status && <p className="project-save-status" role="status">{status}</p>}
    {error && <p className="status-message" role="status">{error}</p>}
    <div className="pdf-action-row"><button type="button" className="primary-btn" onClick={onShowPdf} disabled={busy || !canSave}><FileText size={17}/>Visa PDF</button></div>
  </div>;
}
