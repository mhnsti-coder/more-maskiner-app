// Compensating workflow for a facade record and its private Storage object.
// The metadata row exists while upload runs so Storage cleanup remains authorized
// by the existing row-based DELETE policy if the upload partially succeeds.
export async function persistFacadeObject({ createMetadata, uploadObject, removeObject, deleteMetadata }) {
  const { data, error: metadataError } = await createMetadata();
  if (metadataError) throw metadataError;
  if (!data?.id) throw new Error('Bildinformationen kunde inte skapas.');

  const { error: uploadError } = await uploadObject();
  if (!uploadError) return data.id;

  const { error: cleanupError } = await removeObject();
  if (cleanupError) {
    const error = new Error(`Uppladdningen misslyckades och bildfilens städning kunde inte bekräftas. Bildposten har behållits så att borttagningen kan försökas igen. Ursprungligt fel: ${uploadError.message}; städfel: ${cleanupError.message}`);
    error.cause = uploadError;
    error.cleanupError = cleanupError;
    throw error;
  }

  const { error: rollbackError } = await deleteMetadata(data.id);
  if (rollbackError) {
    const error = new Error(`Uppladdningen misslyckades. Bildfilen togs bort, men bildposten kunde inte återställas. Försök ta bort fasadbilden igen. Ursprungligt fel: ${uploadError.message}; återställningsfel: ${rollbackError.message}`);
    error.cause = uploadError;
    error.rollbackError = rollbackError;
    throw error;
  }

  throw uploadError;
}
