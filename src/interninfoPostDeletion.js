export async function deleteInterninfoPost({ removeObjects, deleteAttachmentMetadata, deletePost }) {
  const { error: storageError } = await removeObjects();
  if (storageError) return { phase: 'storage', error: storageError };

  const { error: metadataError } = await deleteAttachmentMetadata();
  if (metadataError) return { phase: 'metadata', error: metadataError };

  const { error: postError } = await deletePost();
  if (postError) return { phase: 'post', error: postError };

  return { phase: 'complete', error: null };
}
