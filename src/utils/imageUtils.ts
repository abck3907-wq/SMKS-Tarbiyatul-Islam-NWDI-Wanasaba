export function isValidImageUrl(url?: string): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  return (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('/') ||
    trimmed.startsWith('data:image/')
  );
}

/**
 * Resizes and compresses an uploaded image file into a compact data URL
 * so it stays well within Firestore document size limits (no localStorage used).
 */
export async function compressImageFileToDataUrl(
  file: File,
  options: { maxWidth: number; maxHeight: number; quality?: number; preservePng?: boolean },
): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('File yang dipilih harus berupa gambar (PNG, JPG, atau WebP).');
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Format gambar tidak dapat dimuat.'));
    image.src = rawDataUrl;
  });

  const ratio = Math.min(options.maxWidth / img.width, options.maxHeight / img.height, 1);
  const targetW = Math.max(1, Math.round(img.width * ratio));
  const targetH = Math.max(1, Math.round(img.height * ratio));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Browser tidak mendukung pemrosesan gambar.');
  }

  ctx.drawImage(img, 0, 0, targetW, targetH);

  const isPng = options.preservePng && file.type === 'image/png';
  let output = canvas.toDataURL(
    isPng ? 'image/png' : 'image/jpeg',
    isPng ? undefined : (options.quality ?? 0.8),
  );

  // If still large for Firestore document safety (> 320 KB string), re-encode as smaller JPEG
  if (output.length > 320_000) {
    output = canvas.toDataURL('image/jpeg', 0.65);
  }
  if (output.length > 340_000) {
    throw new Error('Ukuran gambar terlalu besar setelah dikompresi. Gunakan gambar beresolusi lebih kecil.');
  }
  return output;
}
