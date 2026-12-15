import { requireSupabase } from './supabase.js';
import { persistFacadeObject } from './facadePersistence.js';
import { removeStorageObjectsSafely } from './storageObjectCleanup.js';
import { validateOpening } from './projectValidation.js';
import { legacySurveyImportPlan, legacyPhotoDataUrlInfo } from './legacySurveyImport.js';
export { createProjectDraft, validateOpening } from './projectValidation.js';

const fail = (error, fallback) => { if (error) { const wrapped = new Error(`${fallback}: ${error.message}`); wrapped.code = error.code; throw wrapped; } };
const mapProject = row => ({ ...row, createdAt: row.created_at, updatedAt: row.updated_at });
const mapOpening = row => ({
  ...row, projectId: row.project_id, facadeId: row.photo_id, number: row.marker_number,
  type: row.opening_type, widthMm: row.module_width_mm, heightMm: row.module_height_mm,
  x: Number(row.x_percent), y: Number(row.y_percent),
});

export async function listProjects(companyId) {
  const { data, error } = await requireSupabase().from('projects').select('*')
    .eq('company_id', companyId).order('updated_at', { ascending: false });
  fail(error, 'Kunde inte hämta projekten');
  const projects = (data || []).map(mapProject);
  const today = localDateString(new Date());
  const stale = projects.filter(project =>
    project.start_date &&
    !['completed', 'archived'].includes(project.status) &&
    project.status !== (project.start_date <= today ? 'active' : 'planned')
  );
  for (const project of stale) {
    const nextStatus = project.start_date <= today ? 'active' : 'planned';
    const { error: statusError } = await requireSupabase().from('projects')
      .update({ status: nextStatus, updated_at: new Date().toISOString() })
      .eq('id', project.id).eq('company_id', companyId);
    fail(statusError, 'Kunde inte uppdatera projektstatus');
    project.status = nextStatus;
  }
  return projects;
}

const localDateString = date => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};
const normalizeProjectValue = value => String(value || '').trim().replace(/\s+/g, ' ').toLocaleLowerCase('sv-SE');

export async function saveProject(project) {
  if (!project?.name?.trim()) throw new Error('Ange projektnamn.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(project.start_date || ''))) throw new Error('Ange projektets startdatum.');
  const client = requireSupabase();
  const name = project.name.trim();
  const projectNumber = String(project.project_number || '').trim();
  const customer = String(project.customer || '').trim();
  const address = String(project.address || '').trim();
  const startDate = project.start_date;
  const plannedEndDate = String(project.planned_end_date || '').trim() || null;
  if (plannedEndDate && !/^\d{4}-\d{2}-\d{2}$/.test(plannedEndDate)) throw new Error('Ange ett giltigt planerat slutdatum.');
  if (plannedEndDate && plannedEndDate < startDate) throw new Error('Planerat slutdatum kan inte vara före startdatum.');
  const status = startDate <= localDateString(new Date()) ? 'active' : 'planned';

  if (!project.id) {
    const { data: existing, error: existingError } = await client.from('projects')
      .select('id,name,customer,address,start_date,project_number')
      .eq('company_id', project.companyId);
    fail(existingError, 'Kunde inte kontrollera befintliga projekt');
    const duplicate = (existing || []).find(row =>
      Boolean(customer || address) &&
      normalizeProjectValue(row.name) === normalizeProjectValue(name) &&
      normalizeProjectValue(row.customer) === normalizeProjectValue(customer) &&
      normalizeProjectValue(row.address) === normalizeProjectValue(address) &&
      row.start_date === startDate
    );
    if (duplicate) throw new Error('Ett identiskt projekt finns redan i Projektarkivet. Öppna det befintliga projektet i stället.');
  }

  const editableValues = {
    name, project_number: projectNumber || null, start_date: startDate,
    planned_end_date: plannedEndDate,
    customer, address, notes: project.notes || '', status,
    updated_at: new Date().toISOString(),
  };
  const query = project.id
    ? client.from('projects').update(editableValues).eq('id', project.id).eq('company_id', project.companyId).select('id').single()
    : client.from('projects').insert({ ...editableValues, company_id: project.companyId, created_by: project.createdBy }).select('id').single();
  const { data, error } = await query;
  if (error?.code === '23505') throw new Error(projectNumber ? 'Projektnumret används redan i företaget.' : 'Projektet kunde inte skapas eftersom det redan finns.');
  fail(error, 'Kunde inte spara projektet');
  return data.id;
}

export async function listProjectMembers(projectId, companyId) {
  const { data, error } = await requireSupabase().from('project_members').select('user_id,added_by,created_at').eq('project_id', projectId).eq('company_id', companyId).order('created_at');
  fail(error, 'Kunde inte hämta projektmedlemmar');
  return data || [];
}
export async function addProjectMember({ projectId, companyId, userId, addedBy }) {
  const { error } = await requireSupabase().from('project_members').upsert({ project_id: projectId, company_id: companyId, user_id: userId, added_by: addedBy }, { onConflict: 'project_id,user_id', ignoreDuplicates: true });
  fail(error, 'Kunde inte lägga till projektmedlemmen');
}
export async function removeProjectMember({ projectId, companyId, userId }) {
  const { error } = await requireSupabase().from('project_members').delete().eq('project_id', projectId).eq('company_id', companyId).eq('user_id', userId);
  fail(error, 'Kunde inte ta bort projektmedlemmen');
}
export async function updateProjectStatus({ projectId, companyId, status, note = '' }) {
  if (!['active','completed'].includes(status)) throw new Error('Ogiltig projektstatus.');
  const { error } = await requireSupabase().rpc('change_project_status', {
    p_project_id: projectId, p_company_id: companyId, p_status: status, p_note: note,
  });
  fail(error, 'Kunde inte ändra projektstatus');
}
export async function listProjectStatusHistory(projectId, companyId) {
  const { data, error } = await requireSupabase().from('project_status_history')
    .select('id,status,note,changed_by,created_at')
    .eq('project_id', projectId).eq('company_id', companyId)
    .order('created_at', { ascending: false });
  fail(error, 'Kunde inte hämta projektets historik');
  return data || [];
}
export async function updatePlannedProjectStartDate({ projectId, companyId, startDate }) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(startDate || ''))) throw new Error('Ange ett giltigt startdatum.');
  const today = localDateString(new Date());
  const status = startDate <= today ? 'active' : 'planned';
  const { data, error } = await requireSupabase().from('projects')
    .update({ start_date: startDate, status, updated_at: new Date().toISOString() })
    .eq('id', projectId).eq('company_id', companyId).eq('status', 'planned')
    .select('id,start_date,status').maybeSingle();
  fail(error, 'Kunde inte ändra startdatumet');
  if (!data) throw new Error('Startdatumet sparades inte. Projektet är inte längre planerat eller så saknas behörighet att ändra det.');
  return data;
}

export async function updatePlannedProjectEndDate({ projectId, companyId, startDate, plannedEndDate }) {
  const value = String(plannedEndDate || '').trim() || null;
  if (value && !/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error('Ange ett giltigt planerat slutdatum.');
  if (value && startDate && value < startDate) throw new Error('Planerat slutdatum kan inte vara före startdatum.');
  const { data, error } = await requireSupabase().from('projects')
    .update({ planned_end_date: value, updated_at: new Date().toISOString() })
    .eq('id', projectId).eq('company_id', companyId)
    .select('id,planned_end_date').maybeSingle();
  fail(error, 'Kunde inte ändra planerat slutdatum');
  if (!data) throw new Error('Slutdatumet sparades inte. Kontrollera projektbehörigheten.');
  return data;
}
export async function getProjectBundle(projectId, companyId) {
  const client = requireSupabase();
  const { data: project, error: projectError } = await client.from('projects').select('*')
    .eq('id', projectId).eq('company_id', companyId).single();
  fail(projectError, 'Kunde inte öppna projektet');
  const [{ data: photos, error: photosError }, { data: openings, error: openingsError }] = await Promise.all([
    client.from('project_photos').select('*').eq('project_id', projectId).eq('company_id', companyId).order('created_at'),
    client.from('project_openings').select('*').eq('project_id', projectId).eq('company_id', companyId).order('marker_number'),
  ]);
  fail(photosError, 'Kunde inte hämta fasadbilder');
  fail(openingsError, 'Kunde inte hämta öppningar');
  // A missing/unavailable object must not prevent the project itself from opening.
  const facades = await Promise.all((photos || []).map(async photo => {
    const { data, error } = await client.storage.from('project-photos').createSignedUrl(photo.storage_path, 3600);
    return {
      ...photo,
      projectId: photo.project_id,
      imageUrl: error ? null : data?.signedUrl || null,
      imageError: error?.message || null,
    };
  }));
  return { project: mapProject(project), facades, openings: (openings || []).map(mapOpening) };
}

export async function replaceFacadeImage({ facadeId, companyId, userId, imageBlob, mimeType }) {
  if (!facadeId || !companyId || !userId) throw new Error('Fasadbild, företag och användare måste anges.');
  if (!(imageBlob instanceof Blob)) throw new Error('Välj en bild att spara.');
  if (imageBlob.size > 20 * 1024 * 1024) throw new Error('Bilden är större än tillåtet (20 MB). Välj en mindre bild.');
  const client = requireSupabase();
  const { data: photo, error: readError } = await client.from('project_photos')
    .select('id,storage_path,project_id').eq('id', facadeId).eq('company_id', companyId).single();
  fail(readError, 'Kunde inte hitta fasadbilden');
  const contentType = mimeType || imageBlob.type || 'image/jpeg';
  const { error: uploadError } = await client.storage.from('project-photos').upload(photo.storage_path, imageBlob, {
    contentType, upsert: true,
  });
  fail(uploadError, 'Kunde inte ersätta fasadbilden');
  const { error: metadataError } = await client.from('project_photos').update({
    mime_type: contentType, file_size: imageBlob.size,
  }).eq('id', facadeId).eq('company_id', companyId);
  fail(metadataError, 'Bilden ersattes, men filinformationen kunde inte uppdateras');
  await client.from('projects').update({ updated_at: new Date().toISOString() })
    .eq('id', photo.project_id).eq('company_id', companyId);
  return facadeId;
}

export async function saveFacade({ projectId, companyId, userId, name, imageBlob, mimeType }) {
  if (!projectId || !companyId || !userId) throw new Error('Projekt, företag och användare måste anges.');
  if (!(imageBlob instanceof Blob)) throw new Error('Välj en bild att spara.');
  if (imageBlob.size > 20 * 1024 * 1024) throw new Error('Bilden är större än tillåtet (20 MB). Välj en mindre bild.');
  const extension = (imageBlob.name?.split('.').pop() || mimeType?.split('/').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
  const id = crypto.randomUUID();
  const storagePath = `${companyId}/${projectId}/${id}.${extension}`;
  const client = requireSupabase();
  const photoValues = {
    id, company_id: companyId, project_id: projectId,
    name: String(name || 'Fasad').trim(), storage_path: storagePath,
    mime_type: mimeType || imageBlob.type || 'image/jpeg', file_size: imageBlob.size,
    created_by: userId,
  };
  const photoId = await persistFacadeObject({
    createMetadata: () => client.from('project_photos').insert(photoValues).select('id').single(),
    uploadObject: () => client.storage.from('project-photos').upload(storagePath, imageBlob, {
      contentType: mimeType || imageBlob.type || 'image/jpeg', upsert: false,
    }),
    removeObject: () => client.storage.from('project-photos').remove([storagePath]),
    deleteMetadata: photoId => client.from('project_photos').delete().eq('id', photoId).eq('company_id', companyId),
  });
  await client.from('projects').update({ updated_at: new Date().toISOString() }).eq('id', projectId).eq('company_id', companyId);
  return photoId;
}


const DOCUMENT_BUCKET = 'project-documents';
const MAX_DOCUMENT_BYTES = 50 * 1024 * 1024;

export async function listProjectDocuments(projectId, companyId) {
  const { data, error } = await requireSupabase().from('project_documents')
    .select('id,company_id,project_id,file_name,storage_path,mime_type,file_size,uploaded_by,created_at')
    .eq('project_id', projectId).eq('company_id', companyId).order('created_at', { ascending: false });
  fail(error, 'Kunde inte hämta projektdokument');
  return data || [];
}

export async function saveProjectDocument({ projectId, companyId, userId, file }) {
  if (!projectId || !companyId || !userId || !(file instanceof Blob)) throw new Error('Välj en fil och kontrollera projektet.');
  if (!file.size || file.size > MAX_DOCUMENT_BYTES) throw new Error('Filen måste vara mindre än 50 MB.');
  const allowed = new Set([
    'application/pdf','application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-powerpoint','application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'text/plain','text/csv','image/jpeg','image/png','image/webp','image/heic','image/heif',
    'application/acad','application/dxf','application/octet-stream'
  ]);
  const mimeType = file.type || 'application/octet-stream';
  const extension = (file.name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '') || 'bin';
  const allowedExtensions = new Set(['pdf','doc','docx','xls','xlsx','ppt','pptx','txt','csv','jpg','jpeg','png','webp','heic','heif','dwg','dxf']);
  if (!allowedExtensions.has(extension) || !allowed.has(mimeType)) throw new Error('Filtypen stöds inte. Välj PDF, Office-dokument, bild eller DWG/DXF-ritning.');
  const id = crypto.randomUUID();
  const storagePath = `${companyId}/${projectId}/${id}.${extension}`;
  const client = requireSupabase();
  const { error: uploadError } = await client.storage.from(DOCUMENT_BUCKET).upload(storagePath, file, {
    contentType: mimeType, upsert: false,
  });
  fail(uploadError, 'Kunde inte ladda upp dokumentet');
  const { data, error } = await client.from('project_documents').insert({
    id, company_id: companyId, project_id: projectId, file_name: file.name,
    storage_path: storagePath, mime_type: mimeType, file_size: file.size, uploaded_by: userId,
  }).select('id').single();
  if (error) {
    await client.storage.from(DOCUMENT_BUCKET).remove([storagePath]);
    fail(error, 'Filen laddades upp men kunde inte kopplas till projektet');
  }
  await client.from('projects').update({ updated_at: new Date().toISOString() })
    .eq('id', projectId).eq('company_id', companyId);
  return data.id;
}

export async function getProjectDocumentUrl(document) {
  const { data, error } = await requireSupabase().storage.from(DOCUMENT_BUCKET)
    .createSignedUrl(document.storage_path, 3600);
  fail(error, 'Kunde inte öppna filen');
  return data.signedUrl;
}

export async function getProjectDocumentDownloadUrl(document) {
  const { data, error } = await requireSupabase().storage.from(DOCUMENT_BUCKET)
    .createSignedUrl(document.storage_path, 300, { download: document.file_name });
  fail(error, 'Kunde inte ladda ned filen');
  return data.signedUrl;
}

export async function renameProjectDocument(document, companyId, fileName) {
  const nextName = String(fileName || '').trim();
  if (!nextName) throw new Error('Ange ett filnamn.');
  if (nextName.length > 180) throw new Error('Filnamnet får vara högst 180 tecken.');
  if (/[\\/\\\\]/.test(nextName)) throw new Error('Filnamnet får inte innehålla snedstreck.');
  const { error } = await requireSupabase().from('project_documents').update({ file_name: nextName })
    .eq('id', document.id).eq('company_id', companyId);
  fail(error, 'Kunde inte byta namn på filen');
  return nextName;
}

export async function deleteProjectDocument(document, companyId) {
  const client = requireSupabase();
  const cleanup = await removeStorageObjectsSafely({
    paths: [document.storage_path],
    removeObjects: paths => client.storage.from(DOCUMENT_BUCKET).remove(paths),
    objectExists: async objectPath => {
      const separator = objectPath.lastIndexOf('/');
      const folder = objectPath.slice(0, separator);
      const fileName = objectPath.slice(separator + 1);
      const { data, error } = await client.storage.from(DOCUMENT_BUCKET).list(folder, { search: fileName, limit: 100 });
      if (error) return { error };
      return { exists: (data || []).some(item => item.id !== null && item.name === fileName) };
    },
  });
  fail(cleanup.error, 'Kunde inte ta bort dokumentfilen');
  const { error } = await client.from('project_documents').delete()
    .eq('id', document.id).eq('company_id', companyId);
  fail(error, 'Kunde inte ta bort dokumentposten');
}

function legacyPhotoBlob(dataUrl) {
  const info = legacyPhotoDataUrlInfo(dataUrl);
  if (!info) throw new Error('En lokal fasadbild har ett format som inte stöds eller är större än 20 MB. Välj en JPEG-, PNG-, WebP-, HEIC- eller HEIF-bild under 20 MB.');
  const base64 = String(dataUrl).slice(String(dataUrl).indexOf(',') + 1);
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: info.mimeType });
}

export async function importLegacySurveyToProject({ survey, projectId, companyId, userId, replaceExistingPhotos = true }) {
  if (!projectId || !companyId || !userId) throw new Error('Välj ett projekt och kontrollera inloggningen.');
  const plan = legacySurveyImportPlan(survey);
  const client = requireSupabase();
  const summary = { importedFacades: 0, reusedFacades: 0, importedOpenings: 0, skippedOpenings: 0, skippedFacades: 0 };

  for (const facade of plan) {
    if (!facade.photo) {
      if (facade.openings.length) summary.skippedFacades += 1;
      continue;
    }
    const taggedName = `${facade.tag} ${facade.name}`;
    const { data: existing, error: existingError } = await client.from('project_photos')
      .select('id,storage_path').eq('project_id', projectId).eq('company_id', companyId).eq('name', taggedName).maybeSingle();
    fail(existingError, 'Kunde inte kontrollera tidigare import');
    let facadeId = existing?.id;
    if (facadeId) {
      summary.reusedFacades += 1;
      if (replaceExistingPhotos) {
        const imageBlob = legacyPhotoBlob(facade.photo);
        await replaceFacadeImage({ facadeId, companyId, userId, imageBlob, mimeType: imageBlob.type });
        summary.replacedFacades = (summary.replacedFacades || 0) + 1;
      }
    } else {
      const imageBlob = legacyPhotoBlob(facade.photo);
      try {
        facadeId = await saveFacade({ projectId, companyId, userId, name: taggedName, imageBlob, mimeType: imageBlob.type });
        summary.importedFacades += 1;
      } catch (error) {
        if (error.code !== '23505') throw error;
        const { data: racedFacade, error: raceError } = await client.from('project_photos')
          .select('id').eq('project_id', projectId).eq('company_id', companyId).eq('name', taggedName).maybeSingle();
        fail(raceError, 'Kunde inte återfinna fasadbild efter samtidig import');
        if (!racedFacade?.id) throw error;
        facadeId = racedFacade.id;
        summary.reusedFacades += 1;
      }
    }

    const { data: savedOpenings, error: openingsError } = await client.from('project_openings')
      .select('id,marker_number').eq('project_id', projectId).eq('company_id', companyId).eq('photo_id', facadeId);
    fail(openingsError, 'Kunde inte kontrollera tidigare importerade markeringar');
    const savedByNumber = new Map((savedOpenings || []).map(row => [Number(row.marker_number), row]));

    for (const opening of facade.openings) {
      if (!opening.value) { summary.skippedOpenings += 1; continue; }
      const existingOpening = savedByNumber.get(opening.value.number);
      await saveOpening({ ...opening.value, id: existingOpening?.id, facadeId, projectId, companyId, userId });
      if (existingOpening) summary.updatedOpenings = (summary.updatedOpenings || 0) + 1;
      else summary.importedOpenings += 1;
    }
  }
  return summary;
}

export async function saveOpening(opening) {
  const checked = validateOpening(opening);
  if (!checked.valid) throw new Error(checked.errors.join(' '));
  if (!opening.projectId || !opening.facadeId || !opening.companyId || !opening.userId) throw new Error('Koppla öppningen till projekt, fasadbild, företag och användare.');
  const value = checked.value;
  const editableValues = {
    marker_number: value.number, opening_type: value.type,
    module_width_mm: value.widthMm, module_height_mm: value.heightMm,
    x_percent: value.x, y_percent: value.y, notes: value.notes,
    updated_at: new Date().toISOString(),
  };
  const client = requireSupabase();
  const query = opening.id
    ? client.from('project_openings').update(editableValues).eq('id', opening.id).eq('company_id', opening.companyId).select('id').single()
    : client.from('project_openings').insert({
        ...editableValues, company_id: opening.companyId, project_id: opening.projectId,
        photo_id: opening.facadeId, created_by: opening.userId,
      }).select('id').single();
  const { data, error } = await query;
  fail(error, 'Kunde inte spara öppningen');
  await client.from('projects').update({ updated_at: new Date().toISOString() }).eq('id', opening.projectId).eq('company_id', opening.companyId);
  return data.id;
}

export async function deleteProject(projectId, companyId) {
  const client = requireSupabase();
  const { data: photos, error: photoError } = await client.from('project_photos').select('storage_path')
    .eq('project_id', projectId).eq('company_id', companyId);
  fail(photoError, 'Kunde inte hämta projektbilderna');
  const { data: documents, error: documentError } = await client.from('project_documents').select('storage_path')
    .eq('project_id', projectId).eq('company_id', companyId);
  fail(documentError, 'Kunde inte hämta projektdokumenten');
  const documentPaths = (documents || []).map(row => row.storage_path);
  if (documentPaths.length) {
    const cleanup = await removeStorageObjectsSafely({
      paths: documentPaths,
      removeObjects: objectPaths => client.storage.from('project-documents').remove(objectPaths),
      objectExists: async objectPath => {
        const separator = objectPath.lastIndexOf('/');
        const folder = objectPath.slice(0, separator);
        const fileName = objectPath.slice(separator + 1);
        const { data, error } = await client.storage.from('project-documents').list(folder, { search: fileName, limit: 100 });
        if (error) return { error };
        return { exists: (data || []).some(item => item.id !== null && item.name === fileName) };
      },
    });
    fail(cleanup.error, 'Kunde inte ta bort projektdokumenten');
  }
  const paths = (photos || []).map(row => row.storage_path);
  if (paths.length) {
    const cleanup = await removeStorageObjectsSafely({
      paths,
      removeObjects: objectPaths => client.storage.from('project-photos').remove(objectPaths),
      objectExists: async objectPath => {
        const separator = objectPath.lastIndexOf('/');
        const folder = objectPath.slice(0, separator);
        const fileName = objectPath.slice(separator + 1);
        const { data, error } = await client.storage.from('project-photos').list(folder, { search: fileName, limit: 100 });
        if (error) return { error };
        return { exists: (data || []).some(item => item.id !== null && item.name === fileName) };
      },
    });
    fail(cleanup.error, 'Kunde inte ta bort projektbilderna');
  }
  const { error } = await client.from('projects').delete().eq('id', projectId).eq('company_id', companyId);
  fail(error, 'Kunde inte ta bort projektet');
}

export async function deleteFacade(facadeId, companyId) {
  const client = requireSupabase();
  const { data: photo, error: readError } = await client.from('project_photos').select('storage_path')
    .eq('id', facadeId).eq('company_id', companyId).single();
  fail(readError, 'Kunde inte hitta fasadbilden');
  const cleanup = await removeStorageObjectsSafely({
    paths: [photo.storage_path],
    removeObjects: paths => client.storage.from('project-photos').remove(paths),
    objectExists: async objectPath => {
      const separator = objectPath.lastIndexOf('/');
      const folder = objectPath.slice(0, separator);
      const fileName = objectPath.slice(separator + 1);
      const { data, error } = await client.storage.from('project-photos').list(folder, { search: fileName, limit: 100 });
      if (error) return { error };
      return { exists: (data || []).some(item => item.id !== null && item.name === fileName) };
    },
  });
  fail(cleanup.error, 'Kunde inte ta bort bildfilen');
  const { error } = await client.from('project_photos').delete().eq('id', facadeId).eq('company_id', companyId);
  fail(error, 'Kunde inte ta bort fasadbilden');
}

export async function deleteOpening(openingId, companyId) {
  const { error } = await requireSupabase().from('project_openings').delete()
    .eq('id', openingId).eq('company_id', companyId);
  fail(error, 'Kunde inte ta bort öppningen');
}
