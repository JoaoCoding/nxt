"use client";

import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, Menu, Search, ShoppingBag, User, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { CategorySummary } from "@/modules/catalog/types";

type SecondaryLink = { label: string; href: string };

export function HeaderClient({
  cartCount,
  clothingCategories,
  nutritionCategories,
  secondaryLinks,
}: {
  cartCount: number;
  clothingCategories: CategorySummary[];
  nutritionCategories: CategorySummary[];
  secondaryLinks: readonly SecondaryLink[];
}) {
  const [open, setOpen] = useState(false);
  const [shopExpanded, setShopExpanded] = useState(false);

  return (
    <>
      {/* Barre de recherche proéminente au centre, comme chez ESN */}
      <form action="/shop" method="get" className="relative hidden flex-1 md:block">
        <Search size={18} strokeWidth={1.75} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
        <input
          name="q"
          type="search"
          placeholder="Rechercher un produit, une catégorie…"
          className="nxt-focus h-11 w-full rounded-full border border-line bg-bone pl-11 pr-4 text-sm text-ink placeholder:text-muted focus-visible:border-ink focus-visible:bg-paper"
        />
      </form>

      <div className="ml-auto flex items-center gap-1">
        <Link href="/shop" aria-label="Rechercher" className="nxt-focus p-2.5 text-ink transition-opacity hover:opacity-60 md:hidden">
          <Search size={20} strokeWidth={1.75} />
        </Link>
        <Link href="/account" aria-label="Mon compte" className="nxt-focus hidden p-2.5 text-ink transition-opacity hover:opacity-60 sm:inline-flex">
          <User size={20} strokeWidth={1.75} />
        </Link>
        <Link href="/cart" aria-label="Panier" className="nxt-focus relative p-2.5 text-ink transition-opacity hover:opacity-60">
          <ShoppingBag size={20} strokeWidth={1.75} />
          {cartCount > 0 && (
            <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-ink px-1 text-[10px] font-bold text-paper">
              {cartCount}
            </span>
          )}
        </Link>
        <button
          aria-label="Menu"
          onClick={() => setOpen(true)}
          className="nxt-focus p-2.5 text-ink transition-opacity hover:opacity-60 lg:hidden"
        >
          <Menu size={20} strokeWidth={1.75} />
        </button>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] bg-ink/50 lg:hidden"
            onClick={() => setOpen(false)}
          >
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 260 }}
              onClick={(e) => e.stopPropagation()}
              className="ml-auto flex h-full w-[88%] max-w-sm flex-col overflow-y-auto bg-paper p-6"
            >
              <div className="mb-8 flex items-center justify-between">
                <span className="nxt-display text-xl">Menu</span>
                <button aria-label="Fermer" onClick={() => setOpen(false)} className="nxt-focus p-2 transition-opacity hover:opacity-60">
                  <X size={22} />
                </button>
              </div>
              <nav className="flex flex-col">
                <div className="border-b border-line">
                  <button
                    onClick={() => setShopExpanded((v) => !v)}
                    className="flex w-full items-center justify-between py-4 nxt-display text-2xl"
                  >
                    Shop
                    <ChevronDown size={20} className={cn("transition-transform", shopExpanded && "rotate-180")} />
                  </button>
                  <AnimatePresence initial={false}>
                    {shopExpanded && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden"
                      >
                        <div className="grid grid-cols-2 gap-6 pb-6">
                          <div>
                            <Link href="/shop/clothing" onClick={() => setOpen(false)} className="text-xs font-semibold uppercase tracking-wide text-muted">
                              Clothing
                            </Link>
                            <ul className="mt-3 flex flex-col gap-2">
                              {clothingCategories.map((cat) => (
                                <li key={cat.id}>
                                  <Link href={`/shop/${cat.slug}`} onClick={() => setOpen(false)} className="text-sm font-medium">
                                    {cat.name}
                                  </Link>
                                </li>
                              ))}
                            </ul>
                          </div>
                          <div>
                            <Link href="/shop/nutrition" onClick={() => setOpen(false)} className="text-xs font-semibold uppercase tracking-wide text-muted">
                              Nutrition
                            </Link>
                            <ul className="mt-3 flex flex-col gap-2">
                              {nutritionCategories.map((cat) => (
                                <li key={cat.id}>
                                  <Link href={`/shop/${cat.slug}`} onClick={() => setOpen(false)} className="text-sm font-medium">
                                    {cat.name}
                                  </Link>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {secondaryLinks.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setOpen(false)}
                    className="border-b border-line py-4 nxt-display text-2xl"
                  >
                    {link.label}
                  </Link>
                ))}
                <Link href="/account" onClick={() => setOpen(false)} className="mt-6 text-sm font-semibold uppercase tracking-wide text-muted">
                  Mon compte
                </Link>
              </nav>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
