import "server-only";

import { redirect, permanentRedirect, notFound } from "next/navigation";
import { createServiceClient } from "@/lib/supabase/server";

/**
 * A appeler quand une page catalogue ne trouve pas son entité par slug.
 * Vérifie la table `redirects` (gérée depuis l'admin SEO) avant de renvoyer
 * un vrai 404 — ainsi un changement de nom/slug de produit ne casse jamais
 * un lien déjà partagé/indexé (backend.md §29).
 */
export async function notFoundOrRedirect(currentPath: string): Promise<never> {
  const db = createServiceClient();
  const { data } = await db.from("redirects").select("to_path, status_code").eq("from_path", currentPath).maybeSingle();

  if (data) {
    if (data.status_code === 301) permanentRedirect(data.to_path);
    redirect(data.to_path);
  }
  notFound();
}
