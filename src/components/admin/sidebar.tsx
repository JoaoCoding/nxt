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
  Gauge,
  Search,
  Truck,
  LayoutTemplate,
  Settings,
  Menu,
  X,
  LogOut,
  ExternalLink,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { adminSignOutAction } from "@/modules/admin/auth";
import { roleHasPermission } from "@/lib/auth/permissions";
import type { AdminRole } from "@/types/database";

const GROUPS = [
  {
    label: null,
    items: [{ href: "/admin", label: "Dashboard", icon: LayoutDashboard, permission: null }],
  },
  {
    label: "Ventes",
    items: [
      { href: "/admin/orders", label: "Commandes", icon: ShoppingCart, permission: "orders:read" },
      { href: "/admin/customers", label: "Clients", icon: Users, permission: "customers:read" },
      { href: "/admin/inventory", label: "Stock", icon: Boxes, permission: "inventory:read" },
    ],
  },
  {
    label: "Catalogue",
    items: [
      { href: "/admin/products", label: "Produits", icon: Package, permission: "products:read" },
      { href: "/admin/categories", label: "Catégories", icon: FolderTree, permission: "products:read" },
      { href: "/admin/collections", label: "Collections", icon: Layers, permission: "collections:read" },
    ],
  },
  {
    label: "Marketing",
    items: [
      { href: "/admin/pre-ouverture", label: "Pré-ouverture", icon: Gauge, permission: "promotions:read" },
      { href: "/admin/promotions", label: "Promotions", icon: Tag, permission: "promotions:read" },
      { href: "/admin/preorders", label: "Précommandes", icon: Clock, permission: "preorders:read" },
      { href: "/admin/content", label: "Contenus", icon: LayoutTemplate, permission: "content:write" },
      { href: "/admin/seo", label: "SEO", icon: Search, permission: "seo:write" },
    ],
  },
  {
    label: "Configuration",
    items: [
      { href: "/admin/shipping", label: "Livraison", icon: Truck, permission: "shipping:write" },
      { href: "/admin/settings", label: "Paramètres", icon: Settings, permission: "settings:write" },
    ],
  },
] as const;

export function AdminSidebar({
  fullName,
  email,
  role,
  badges = {},
}: {
  fullName: string | null;
  email: string;
  role: AdminRole;
  /** Pastilles de compteur par href (ex. commandes à expédier). */
  badges?: Record<string, number>;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const canAccess = (permission: string | null) => !permission || roleHasPermission(role, permission);
  const name = fullName ?? email;

  const logo = (
    <Link href="/admin" className="flex items-center gap-3">
      <Image src="/logo-white.png" alt="NXT" width={528} height={147} className="h-5 w-auto" />
      <span className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-ink">Admin</span>
    </Link>
  );

  return (
    <>
      {/* Barre mobile */}
      <header className="fixed inset-x-0 top-0 z-30 flex h-14 items-center justify-between bg-[#0b0b0b] px-4 text-white md:hidden">
        {logo}
        <button type="button" onClick={() => setOpen(true)} aria-label="Ouvrir le menu" className="rounded-lg p-2 hover:bg-white/10">
          <Menu size={22} />
        </button>
      </header>
      {open && <div className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm md:hidden" onClick={() => setOpen(false)} />}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-72 shrink-0 flex-col bg-[#0b0b0b] text-white transition-transform duration-300 md:sticky md:top-0 md:z-auto md:h-screen md:w-64 md:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex h-16 items-center justify-between px-5">
          {logo}
          <button type="button" onClick={() => setOpen(false)} aria-label="Fermer le menu" className="rounded-lg p-1.5 hover:bg-white/10 md:hidden">
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 pb-4 pt-2">
          {GROUPS.map((group, gi) => {
            const items = group.items.filter((item) => canAccess(item.permission));
            if (items.length === 0) return null;
            return (
              <div key={gi} className="mb-5">
                {group.label && (
                  <p className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-white/35">{group.label}</p>
                )}
                {items.map((item) => {
                  const isActive = pathname === item.href || (item.href !== "/admin" && pathname.startsWith(item.href));
                  const Icon = item.icon;
                  const badge = badges[item.href];
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setOpen(false)}
                      className={cn(
                        "group relative mb-0.5 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                        isActive ? "bg-white/10 text-white" : "text-white/60 hover:bg-white/5 hover:text-white"
                      )}
                    >
                      {isActive && <span className="absolute -left-3 top-2 bottom-2 w-1 rounded-r-full bg-accent" />}
                      <Icon size={17} strokeWidth={1.75} className={isActive ? "text-accent" : undefined} />
                      <span className="flex-1">{item.label}</span>
                      {badge ? (
                        <span className="rounded-full bg-accent px-1.5 py-0.5 text-[10px] font-bold leading-none text-ink">{badge}</span>
                      ) : null}
                    </Link>
                  );
                })}
              </div>
            );
          })}
        </nav>

        <Link
          href="/"
          target="_blank"
          className="mx-3 mb-2 flex items-center justify-between rounded-xl border border-white/10 px-3 py-2.5 text-xs font-semibold text-white/70 transition-colors hover:bg-white/5 hover:text-white"
        >
          Voir la boutique <ExternalLink size={13} />
        </Link>

        <div className="mx-3 mb-3 flex items-center gap-3 rounded-2xl bg-white/5 p-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-bold text-ink">
            {name.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{name}</p>
            <p className="text-[10px] font-medium uppercase tracking-wider text-white/45">{role}</p>
          </div>
          <form action={adminSignOutAction}>
            <button type="submit" aria-label="Se déconnecter" title="Se déconnecter" className="rounded-lg p-2 text-white/50 transition-colors hover:bg-white/10 hover:text-white">
              <LogOut size={16} />
            </button>
          </form>
        </div>
      </aside>
    </>
  );
}
