import "server-only";

import { redirect } from "next/navigation";
import { createServiceClient } from "@/lib/supabase/server";
import { createSessionClient } from "@/lib/supabase/server";
import type { AdminRole } from "@/types/database";
import { roleHasPermission } from "./permissions";

export { roleHasPermission };

export type CurrentAdmin = {
  id: string;
  email: string;
  role: AdminRole;
  fullName: string | null;
};

/**
 * Résout l'admin courant depuis la session Supabase Auth.
 * Retourne null si non connecté ou si le compte n'est pas un admin actif.
 */
export async function getCurrentAdmin(): Promise<CurrentAdmin | null> {
  const session = await createSessionClient();
  const {
    data: { user },
  } = await session.auth.getUser();

  if (!user) return null;

  const service = createServiceClient();
  const { data: adminRow } = await service
    .from("admin_users")
    .select("id, role, full_name, is_active")
    .eq("id", user.id)
    .maybeSingle();

  if (!adminRow || !adminRow.is_active) return null;

  return {
    id: user.id,
    email: user.email ?? "",
    role: adminRow.role,
    fullName: adminRow.full_name,
  };
}

/**
 * A appeler en haut de chaque layout/page admin protégée.
 * Redirige vers /admin/login si non connecté, ou vers /admin si permission manquante.
 */
export async function requirePermission(permission: string): Promise<CurrentAdmin> {
  const admin = await getCurrentAdmin();
  if (!admin) redirect("/admin/login");
  if (!roleHasPermission(admin.role, permission)) redirect("/admin?error=forbidden");
  return admin;
}
