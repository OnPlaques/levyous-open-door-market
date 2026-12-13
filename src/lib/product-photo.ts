export const PHOTO_ACCEPT = "image/jpeg,image/png,image/webp,image/heic,image/heif";
const SIZE = 800;

/** A plain-English problem with the chosen file, or null when it is fine. */
export function photoProblem(file: File): string | null {
  if (!file.type.startsWith("image/")) return "Choose a photo.";
  if (file.size > 15 * 1024 * 1024) return "That photo is too big.";
  return null;
}

/**
 * Makes every product photo the same: a square, 800 px, on white.
 * The whole product stays in the picture (nothing is cropped or changed); only the size and
 * quality are tuned so it loads fast and looks sharp at small sizes.
 */
export async function prepareProductPhoto(file: File): Promise<Blob | null> {
  if (typeof createImageBitmap !== "function") return null;
  try {
    const bitmap = await createImageBitmap(file);
    const canvas = document.createElement("canvas");
    canvas.width = SIZE;
    canvas.height = SIZE;
    const context = canvas.getContext("2d");
    if (!context) return null;
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, SIZE, SIZE);
    context.imageSmoothingQuality = "high";
    const scale = Math.min(SIZE / bitmap.width, SIZE / bitmap.height);
    const w = Math.round(bitmap.width * scale);
    const h = Math.round(bitmap.height * scale);
    context.drawImage(bitmap, Math.round((SIZE - w) / 2), Math.round((SIZE - h) / 2), w, h);
    bitmap.close?.();
    return await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.88));
  } catch {
    return null;
  }
}
