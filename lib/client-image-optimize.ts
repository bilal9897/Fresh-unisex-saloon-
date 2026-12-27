'use client';

/**
 * Optimizes uploaded raster images client-side into WebP (or AVIF when supported and requested)
 * capped at maxDimension px before uploading to R2, preserving aspect ratio.
 */
export async function optimizeImageForUpload(
  file: File,
  preferredFormat: 'image/webp' | 'image/avif' = 'image/webp',
  maxDimension = 1600,
  quality = 0.84
): Promise<{ file: File; width: number | null; height: number | null }> {
  if (!file.type.startsWith('image/') || file.type === 'image/avif') {
    return { file, width: null, height: null };
  }

  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
    const targetW = Math.max(1, Math.round(bitmap.width * scale));
    const targetH = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      bitmap.close();
      return { file, width: bitmap.width, height: bitmap.height };
    }

    ctx.drawImage(bitmap, 0, 0, targetW, targetH);
    bitmap.close();

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), preferredFormat, quality)
    );

    if (!blob || blob.size === 0) {
      return { file, width: targetW, height: targetH };
    }

    const ext = preferredFormat === 'image/avif' ? 'avif' : 'webp';
    const baseName = file.name.replace(/\.[^.]+$/, '') || 'image';
    const optimized = new File([blob], `${baseName}.${ext}`, { type: preferredFormat });

    return { file: optimized, width: targetW, height: targetH };
  } catch {
    return { file, width: null, height: null };
  }
}
