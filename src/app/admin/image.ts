"use client";

/** Longest edge of an uploaded painting. Large enough for a full-screen view on a 4K display. */
const MAX_EDGE = 2400;
const QUALITY = 0.86;

export const ACCEPTED_IMAGES = "image/jpeg,image/png,image/webp,image/heic,image/heif";

/**
 * Resizes and re-encodes a photo to WebP in the browser before upload, so a
 * 10 MB phone photo becomes ~300–800 KB and the gallery stays fast. EXIF
 * orientation is applied, and location metadata is dropped in the process.
 */
export async function compressImage(file: File): Promise<{ blob: Blob; width: number; height: number }> {
  // Already small and web-ready: keep the original bytes.
  if (file.type === "image/webp" && file.size < 900 * 1024) {
    const bitmap = await createImageBitmap(file).catch(() => null);
    if (bitmap && Math.max(bitmap.width, bitmap.height) <= MAX_EDGE) {
      const size = { width: bitmap.width, height: bitmap.height };
      bitmap.close();
      return { blob: file, ...size };
    }
    bitmap?.close();
  }
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error("This image format can’t be read here. Please use a JPG, PNG or WebP file.");
  }
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Couldn’t process the image.");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const encode = (type: string) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, QUALITY));
  let blob = await encode("image/webp");
  // Older Safari can't encode WebP and silently returns PNG; use JPEG there.
  if (!blob || blob.type !== "image/webp") blob = await encode("image/jpeg");
  if (!blob) throw new Error("Couldn’t process the image.");
  return { blob, width, height };
}

export function formatBytes(n: number) {
  return n < 1024 * 1024 ? `${Math.round(n / 1024)} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`;
}
