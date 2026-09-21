/**
 * Compression d'image côté navigateur, avant envoi au stockage.
 *
 * Une photo produit sortie d'un appareil ou d'un générateur fait couramment
 * 1 à 3 Mo en PNG, alors que 200 Ko en WebP suffisent largement à l'affichage :
 * les visiteurs ne reçoivent de toute façon qu'une version redimensionnée par
 * next/image. Sans cette étape, seul le stockage grossit — pour rien.
 */

const DEFAULT_MAX_SIDE = 1800;
const QUALITY = 0.82;

export type CompressionResult = {
  file: File;
  originalBytes: number;
  finalBytes: number;
  compressed: boolean;
};

export async function compressImage(file: File, maxSide = DEFAULT_MAX_SIDE): Promise<CompressionResult> {
  const original = { file, originalBytes: file.size, finalBytes: file.size, compressed: false };

  // Le SVG est déjà vectoriel : le rastériser le dégraderait.
  if (!file.type.startsWith("image/") || file.type === "image/svg+xml") return original;
  if (typeof createImageBitmap !== "function") return original;

  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return original;

    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close?.();

    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", QUALITY));

    // Déjà optimisée : on garde l'originale plutôt que de la ré-encoder pour rien.
    if (!blob || blob.size >= file.size) return original;

    const name = `${file.name.replace(/\.[^.]+$/, "")}.webp`;
    return {
      file: new File([blob], name, { type: "image/webp" }),
      originalBytes: file.size,
      finalBytes: blob.size,
      compressed: true,
    };
  } catch {
    // Format exotique ou navigateur récalcitrant : on envoie l'originale.
    return original;
  }
}

export function formatBytes(bytes: number) {
  return bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} Mo` : `${Math.round(bytes / 1024)} Ko`;
}
