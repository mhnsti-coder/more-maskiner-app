// Replace a company logo without leaving the company pointed at a missing file.
export async function replaceCompanyLogo({
  companyId,
  file,
  previousPath,
  uploadLogo,
  updateCompany,
  removeLogo,
}) {
  const nextPath = await uploadLogo(companyId, file);
  let updated;

  try {
    updated = await updateCompany(nextPath);
  } catch (error) {
    const cleanup = await removeLogo(nextPath);
    if (cleanup?.error) {
      throw new Error(`${error.message || error} Den nya uppladdade logotypfilen kunde inte städas bort: ${cleanup.error.message || cleanup.error}`);
    }
    throw error;
  }

  let cleanupError = null;
  if (previousPath && previousPath !== nextPath) {
    try {
      const cleanup = await removeLogo(previousPath);
      cleanupError = cleanup?.error || null;
    } catch (error) {
      cleanupError = error;
    }
  }

  return { nextPath, updated, cleanupError };
}
