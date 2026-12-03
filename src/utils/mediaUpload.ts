import { convertImageToWebp } from './webpConverter';
import type { MediaMeta, MediaRef } from '../types/atelier';

export async function prepareAndStoreUpload(
  file: File,
  putMediaBlob: (blob: Blob, meta: MediaMeta, explicitId?: string) => Promise<MediaRef>
): Promise<MediaRef> {
  try {
    const res = await convertImageToWebp(file);
    return await putMediaBlob(res.blob, {
      mime: res.mime,
      width: res.width,
      height: res.height,
      bytes: res.blob.size,
      originalName: file.name,
    });
  } catch {
    return await putMediaBlob(file, {
      mime: file.type || 'image/jpeg',
      bytes: file.size,
      originalName: file.name,
    });
  }
}

export function parseNumericRm(priceLabel: string): number | null {
  const match = priceLabel.replace(/,/g, '').match(/(\d+(?:\.\d+)?)/);
  if (!match) return null;
  const num = Number(match[1]);
  return Number.isFinite(num) ? num : null;
}
