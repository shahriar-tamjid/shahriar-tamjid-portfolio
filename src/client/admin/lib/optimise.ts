/**
 * Client-side image optimiser.
 *
 * Rules (from the build spec):
 * - Resize so the longest edge is at most 1600 px.
 * - Re-encode to WebP at quality ~0.82 (step down until the result is <= 400 KB).
 * - SVG and GIF pass through unchanged (SVG stays vector, GIF keeps animation).
 * - Never upload more than 1.5 MB; "keep original" is disabled above that.
 * - No server-side image work: the Worker only stores and serves the bytes.
 */

export const OPTIMISE_MAX_EDGE = 1600;
export const OPTIMISE_QUALITY = 0.82;
export const OPTIMISE_TARGET_BYTES = 400 * 1024;
// Same value as MEDIA_MAX_BYTES in @shared/schemas: 1.5 MB (1,500,000 bytes).
export const MEDIA_MAX_BYTES = 1_500_000;

export interface OptimiseResult {
  /** File to upload when the user keeps the optimised version. */
  optimisedFile: File;
  /** The untouched original file. */
  originalFile: File;
  originalBytes: number;
  outputBytes: number;
  width: number | null;
  height: number | null;
  /** True when the image is SVG/GIF or could not be decoded (uploaded as-is). */
  passthrough: boolean;
  /** True when the optimised file is actually smaller than the original. */
  optimised: boolean;
}

function renameExt(file: File, ext: string, mime: string): File {
  const base = file.name.replace(/\.[^.]+$/, "") || "image";
  return new File([file], `${base}.${ext}`, { type: mime });
}

async function encodeWebp(canvas: HTMLCanvasElement, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), "image/webp", quality);
  });
}

export async function optimiseImage(file: File): Promise<OptimiseResult> {
  const originalBytes = file.size;
  const passthroughResult = (width: number | null = null, height: number | null = null): OptimiseResult => ({
    optimisedFile: file,
    originalFile: file,
    originalBytes,
    outputBytes: originalBytes,
    width,
    height,
    passthrough: true,
    optimised: false,
  });

  const isSvg = file.type === "image/svg+xml" || /\.svg$/i.test(file.name);
  if (isSvg) {
    return { ...passthroughResult(), optimisedFile: renameExt(file, "svg", "image/svg+xml") };
  }
  if (file.type === "image/gif" || /\.gif$/i.test(file.name)) {
    return passthroughResult();
  }

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    // Format the browser cannot decode (for example some AVIF builds): keep original.
    return passthroughResult();
  }

  try {
    const scale = Math.min(1, OPTIMISE_MAX_EDGE / Math.max(bitmap.width, bitmap.height));
    let width = Math.max(1, Math.round(bitmap.width * scale));
    let height = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return passthroughResult(bitmap.width, bitmap.height);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(bitmap, 0, 0, width, height);

    let blob: Blob | null = null;
    const qualities = [OPTIMISE_QUALITY, 0.72, 0.62, 0.5];
    for (const quality of qualities) {
      blob = await encodeWebp(canvas, quality);
      if (blob && blob.size <= OPTIMISE_TARGET_BYTES) break;
    }

    // Still too large: shrink the longest edge and try again.
    if (blob && blob.size > OPTIMISE_TARGET_BYTES) {
      width = Math.max(1, Math.round(width * 0.75));
      height = Math.max(1, Math.round(height * 0.75));
      canvas.width = width;
      canvas.height = height;
      ctx.drawImage(bitmap, 0, 0, width, height);
      blob = await encodeWebp(canvas, 0.7);
    }

    if (!blob) return passthroughResult(bitmap.width, bitmap.height);

    // If re-encoding made the file bigger and the original is under the cap, keep it.
    if (blob.size >= originalBytes && originalBytes <= MEDIA_MAX_BYTES) {
      return {
        optimisedFile: file,
        originalFile: file,
        originalBytes,
        outputBytes: originalBytes,
        width: bitmap.width,
        height: bitmap.height,
        passthrough: false,
        optimised: false,
      };
    }

    const optimisedFile = new File([blob], renameExt(file, "webp", "image/webp").name, {
      type: "image/webp",
    });
    return {
      optimisedFile,
      originalFile: file,
      originalBytes,
      outputBytes: blob.size,
      width,
      height,
      passthrough: false,
      optimised: true,
    };
  } finally {
    bitmap.close();
  }
}

/** Pick the file to upload: original when requested and allowed, else optimised. */
export function chooseUploadFile(result: OptimiseResult, keepOriginal: boolean): File {
  if (keepOriginal && result.originalBytes <= MEDIA_MAX_BYTES) return result.originalFile;
  return result.optimisedFile;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
