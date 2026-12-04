"use client";
/** Resizes to ≤ maxDim and re-encodes as JPEG through a canvas, which drops EXIF metadata (including GPS). */
export async function compressImage(file: Blob, maxDim = 1600, quality = 0.85) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob: Blob = await new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("Couldn't encode image"))), "image/jpeg", quality));
  return { blob, width: canvas.width, height: canvas.height };
}
export const ACCEPTED_IMAGES = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"];
