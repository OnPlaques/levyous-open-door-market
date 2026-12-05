export const RECEIPT_ACCEPT = "image/*,application/pdf";
export const RECEIPT_MAX_BYTES = 8 * 1024 * 1024;

const EXTENSION: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/heic": "heic",
  "image/heif": "heif",
  "application/pdf": "pdf",
};

/** A plain-English problem with the chosen file, or null when it is fine. */
export function receiptProblem(file: File): string | null {
  if (file.type !== "application/pdf" && !file.type.startsWith("image/")) {
    return "Choose a photo or a PDF of the receipt.";
  }
  if (file.size > RECEIPT_MAX_BYTES) return "That file is too big. The limit is 8 MB.";
  return null;
}

export type PreparedReceipt = { body: Blob; contentType: string; extension: string };

/** Shrinks phone photos so they upload quickly on mobile data. Falls back to the original file. */
export async function prepareReceipt(file: File): Promise<PreparedReceipt> {
  if (file.type.startsWith("image/") && typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file);
      const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const context = canvas.getContext("2d");
      if (context) {
        context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        bitmap.close?.();
        const blob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob(resolve, "image/jpeg", 0.8),
        );
        if (blob && blob.size < file.size) {
          return { body: blob, contentType: "image/jpeg", extension: "jpg" };
        }
      }
    } catch {
      // Not every browser can read every photo type. Send the original instead.
    }
  }
  return {
    body: file,
    contentType: file.type || "image/jpeg",
    extension: EXTENSION[file.type] ?? "jpg",
  };
}
