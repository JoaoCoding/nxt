import type { AdminRole } from "@/types/database";

/**
 * Hiérarchie des rôles admin (backend.md §18). Module pur (pas de "server-only")
 * pour pouvoir être importé aussi bien côté serveur que dans des Client Components
 * (ex. affichage conditionnel de la sidebar admin).
 */
const ROLE_PERMISSIONS: Record<AdminRole, string[]> = {
  support: ["orders:read", "orders:update_status", "customers:read"],
  editor: ["products:read", "products:write", "collections:read", "collections:write", "categories:write", "seo:write", "content:write"],
  manager: [
    "orders:read",
    "orders:update_status",
    "customers:read",
    "products:read",
    "products:write",
    "collections:read",
    "collections:write",
    "categories:write",
    "inventory:read",
    "inventory:write",
    "promotions:read",
    "promotions:write",
    "preorders:read",
    "preorders:write",
    "seo:write",
    "content:write",
    "shipping:write",
  ],
  admin: ["*"],
  owner: ["*"],
};

export function roleHasPermission(role: AdminRole, permission: string) {
  const perms = ROLE_PERMISSIONS[role] ?? [];
  return perms.includes("*") || perms.includes(permission);
}
