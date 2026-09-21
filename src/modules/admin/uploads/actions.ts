"use server";

import { createServiceClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/auth/rbac";

export type SignedUpload = {
  path: string;
  token: string;
  publicUrl: string;
} | null;

/**
 * Prépare un upload direct navigateur → Supabase Storage.
 *
 * Les Server Actions plafonnent le corps de requête (1 Mo par défaut, ~4,5 Mo
 * maximum sur Vercel) : faire transiter une photo par une action condamnait
 * l'upload dès qu'on dépassait ce seuil. On renvoie donc une URL signée et le
 * fichier part directement vers le bucket, sans passer par le serveur Next.
 */
export async function createUploadUrlAction(folder: string, fileName: string): Promise<SignedUpload> {
  await requirePermission("content:write");

  const safeFolder = folder.replace(/[^a-z0-9/-]/gi, "");
  const safeName = fileName.replace(/[^a-zA-Z0-9.-]/g, "-").slice(-80);
  const path = `${safeFolder}/${Date.now()}-${safeName}`;

  const db = createServiceClient();
  const { data, error } = await db.storage.from("products").createSignedUploadUrl(path);
  if (error || !data) return null;

  const { data: pub } = db.storage.from("products").getPublicUrl(path);
  return { path: data.path, token: data.token, publicUrl: pub.publicUrl };
}
