export async function persistInterninfoAttachment({ createMetadata, uploadObject, removeObject, deleteMetadata }) {
  const { data: metadata, error: metadataError } = await createMetadata();
  if (metadataError || !metadata?.id) {
    const error = new Error(metadataError?.message || 'Kunde inte skapa bilagans information.');
    error.code = metadataError?.code;
    throw error;
  }

  const { error: uploadError } = await uploadObject();
  if (!uploadError) return metadata.id;

  const { error: cleanupError } = await removeObject();
  if (cleanupError) {
    throw new Error('Bilagan kunde inte laddas upp och filstädningen misslyckades. Metadata har sparats så att städningen kan undersökas: ' + cleanupError.message);
  }

  const { error: rollbackError } = await deleteMetadata(metadata.id);
  if (rollbackError) {
    throw new Error('Bilagan kunde inte laddas upp. Filen städades bort men metadata kunde inte återställas: ' + rollbackError.message);
  }

  const error = new Error(uploadError.message || 'Bilagan kunde inte laddas upp.');
  error.code = uploadError.code;
  throw error;
}
