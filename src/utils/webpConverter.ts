export interface WebpConvertOptions {
  maxEdge?: number;
  quality?: number;
}

export interface WebpConvertResult {
  blob: Blob;
  width: number;
  height: number;
  mime: 'image/webp';
  originalBytes: number;
  convertedBytes: number;
}

function loadHtmlImage(file: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    if (typeof Image === 'undefined' || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') {
      reject(new Error('Image decoding is unavailable in this environment'));
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Failed to decode source image'));
    };
    img.src = objectUrl;
  });
}

function canvasToWebpBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    if (typeof canvas.toBlob !== 'function') {
      reject(new Error('Canvas toBlob is not supported'));
      return;
    }

    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Canvas WebP encoding returned null'));
          return;
        }
        resolve(blob);
      },
      'image/webp',
      quality
    );
  });
}

export async function convertImageToWebp(
  file: File | Blob,
  options?: WebpConvertOptions
): Promise<WebpConvertResult> {
  if (typeof document === 'undefined' && typeof OffscreenCanvas === 'undefined') {
    throw new Error('WebP conversion requires a browser canvas environment');
  }

  const maxEdge = options?.maxEdge ?? 1920;
  const quality = options?.quality ?? 0.84;
  const originalBytes = file.size;

  let source: ImageBitmap | HTMLImageElement;
  let srcWidth = 0;
  let srcHeight = 0;
  let isBitmap = false;

  if (typeof createImageBitmap === 'function') {
    const bitmap = await createImageBitmap(file);
    source = bitmap;
    srcWidth = bitmap.width;
    srcHeight = bitmap.height;
    isBitmap = true;
  } else {
    const img = await loadHtmlImage(file);
    source = img;
    srcWidth = img.naturalWidth || img.width;
    srcHeight = img.naturalHeight || img.height;
  }

  try {
    if (srcWidth <= 0 || srcHeight <= 0) {
      throw new Error('Source image has invalid dimensions');
    }

    const longest = Math.max(srcWidth, srcHeight);
    const scale = longest > maxEdge ? maxEdge / longest : 1;
    const targetW = Math.max(1, Math.round(srcWidth * scale));
    const targetH = Math.max(1, Math.round(srcHeight * scale));

    let blob: Blob;

    if (typeof document !== 'undefined') {
      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('Failed to obtain 2D canvas context');
      }
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(source, 0, 0, targetW, targetH);
      blob = await canvasToWebpBlob(canvas, quality);
    } else {
      const offscreen = new OffscreenCanvas(targetW, targetH);
      const ctx = offscreen.getContext('2d');
      if (!ctx) {
        throw new Error('Failed to obtain OffscreenCanvas 2D context');
      }
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(source, 0, 0, targetW, targetH);
      blob = await offscreen.convertToBlob({ type: 'image/webp', quality });
    }

    return {
      blob,
      width: targetW,
      height: targetH,
      mime: 'image/webp',
      originalBytes,
      convertedBytes: blob.size,
    };
  } finally {
    if (isBitmap && 'close' in source && typeof source.close === 'function') {
      source.close();
    }
  }
}
