// Retry-safe cleanup: Storage does not document remove() behavior for missing paths.
// If remove() reports an error, verify each path through the bucket's SELECT policy.
// Treat only confirmed absence as already cleaned; never hide a listing error.
export async function removeStorageObjectsSafely({ paths, removeObjects, objectExists }) {
  const uniquePaths = [...new Set((paths || []).filter(Boolean))];
  if (!uniquePaths.length) return { error: null, alreadyMissing: [] };

  const { error } = await removeObjects(uniquePaths);
  if (!error) return { error: null, alreadyMissing: [] };

  const checks = await Promise.all(uniquePaths.map(async path => {
    try {
      const result = await objectExists(path);
      if (result?.error) return { path, error: result.error };
      return { path, exists: Boolean(result?.exists) };
    } catch (checkError) {
      return { path, error: checkError };
    }
  }));

  const failedCheck = checks.find(check => check.error);
  if (failedCheck) {
    return {
      error: new Error(`Storage-raderingen misslyckades och filens status kunde inte kontrolleras (${failedCheck.path}): ${failedCheck.error.message || failedCheck.error}`),
      cause: error,
    };
  }

  const stillPresent = checks.filter(check => check.exists).map(check => check.path);
  if (stillPresent.length) {
    return {
      error: new Error(`Storage-raderingen misslyckades. Följande filer finns fortfarande kvar: ${stillPresent.join(', ')}. Ursprungligt fel: ${error.message}`),
      cause: error,
    };
  }

  return { error: null, alreadyMissing: uniquePaths };
}
