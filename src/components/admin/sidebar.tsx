"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  LayoutDashboard,
  Package,
  FolderTree,
  Layers,
  ShoppingCart,
  Users,
  Boxes,
  Tag,
  Clock,
  Search,
  Truck,
  LayoutTemplate,
  Settings,
  Menu,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { adminSignOutAction } from "@/modules/admin/auth";
import { roleHasPermission } from "@/lib/auth/permissions";
import type { AdminRole } from "@/types/database";

const NAV = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, permission: null },
  { href: "/admin/products", label: "Produits", icon: Package, permission: "products:read" },
  { href: "/admin/categories", label: "Catégories", icon: FolderTree, permission: "products:read" },
  { href: "/admin/collections", label: "Collections", icon: Layers, permission: "collections:read" },
  { href: "/admin/orders", label: "Commandes", icon: ShoppingCart, permission: "orders:read" },
  { href: "/admin/customers", label: "Clients", icon: Users, permission: "customers:read" },
  { href: "/admin/inventory", label: "Stock", icon: Boxes, permission: "inventory:read" },
  { href: "/admin/promotions", label: "Promotions", icon: Tag, permission: "promotions:read" },
  { href: "/admin/preorders", label: "Précommandes", icon: Clock, permission: "preorders:read" },
  { href: "/admin/shipping", label: "Livraison", icon: Truck, permission: "shipping:write" },
  { href: "/admin/content", label: "Contenus", icon: LayoutTemplate, permission: "content:write" },
  { href: "/admin/seo", label: "SEO", icon: Search, permission: "seo:write" },
  { href: "/admin/settings", label: "Paramètres", icon: Settings, permission: "settings:write" },
] as const;

export function AdminSidebar({
  fullName,
  email,
  role,
}: {
  fullName: string | null;
  email: string;
  role: AdminRole;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const canAccess = (permission: string | null) => !permission || roleHasPermission(role, permission);

  const logo = (
    <Link href="/admin" className="flex items-center gap-3">
      <Image src="/logo.png" alt="NXT" width={528} height={147} className="h-5 w-auto" />
      <span className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">Admin</span>
    </Link>
  );

  return (
    <>
      {/* Barre mobile */}
      <header className="fixed inset-x-0 top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-paper px-4 md:hidden">
        {logo}
        <button type="button" onClick={() => setOpen(true)} aria-label="Ouvrir le menu" className="p-2">
          <Menu size={22} />
        </button>
      </header>
      {open && <div className="fixed inset-0 z-40 bg-ink/40 md:hidden" onClick={() => setOpen(false)} />}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-64 shrink-0 flex-col border-r border-line bg-paper transition-transform md:sticky md:top-0 md:z-auto md:h-screen md:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-line px-6">
          {logo}
          <button type="button" onClick={() => setOpen(false)} aria-label="Fermer le menu" className="p-1 md:hidden">
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4">
          {NAV.filter((item) => canAccess(item.permission)).map((item) => {
            const isActive = pathname === item.href || (item.href !== "/admin" && pathname.startsWith(item.href));
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={cn(
                  "mb-1 flex items-center gap-3 px-3 py-2.5 text-sm font-medium transition-colors",
                  isActive ? "bg-ink text-paper" : "text-ink/70 hover:bg-bone"
                )}
              >
                <Icon size={17} strokeWidth={1.75} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-line p-4">
          <p className="truncate text-xs font-semibold">{fullName ?? email}</p>
          <p className="text-xs uppercase text-muted">{role}</p>
          <form action={adminSignOutAction} className="mt-3">
            <button type="submit" className="text-xs font-semibold text-muted hover:text-danger">
              Se déconnecter
            </button>
          </form>
        </div>
      </aside>
    </>
  );
}
