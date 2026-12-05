export async function uploadPrescriptionFile(
  file: File
): Promise<{ fileName: string; fileUrl: string }> {
  const safeName = file.name.replace(/[^\w.\-]+/g, '_');
  if (file.size <= 2 * 1024 * 1024) {
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('File read failed'));
        reader.readAsDataURL(file);
      });
      if (dataUrl) {
        return { fileName: safeName, fileUrl: dataUrl };
      }
    } catch {
      // fall through
    }
  }
  return {
    fileName: safeName,
    fileUrl: `local:${safeName}`,
  };
}
