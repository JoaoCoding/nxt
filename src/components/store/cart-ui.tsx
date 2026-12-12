"use client";

import Image from "next/image";
import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { Minus, Package, Plus, ShoppingBag, X } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/button";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";
import { getCartPanelAction, type CartPanelData, type CartSuggestion } from "@/modules/cart/panel";
import {
  addToCartAction,
  applyDiscountAction,
  removeCartItemAction,
  removeDiscountAction,
  swapCartItemVariantAction,
  updateCartItemAction,
} from "@/modules/cart/actions";

type CartUIValue = { open: () => void; close: () => void };

const CartUIContext = createContext<CartUIValue>({ open: () => {}, close: () => {} });

/** Permet d'ouvrir le panneau depuis n'importe quel composant client. */
export function useCartUI() {
  return useContext(CartUIContext);
}

export function CartUIProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [data, setData] = useState<CartPanelData | null>(null);
  const [busy, setBusy] = useState(false);
  const [code, setCode] = useState("");
  // Panneau latéral sur grand écran, tiroir qui monte depuis le bas sur
  // mobile (registre « bottom sheet », moins intrusif qu'une page entière).
  const [isDesktop, setIsDesktop] = useState(() => (typeof window === "undefined" ? true : window.matchMedia("(min-width: 640px)").matches));

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 640px)");
    const handler = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  const refresh = useCallback(async () => {
    setData(await getCartPanelAction());
  }, []);

  const open = useCallback(() => {
    setIsOpen(true);
    void refresh();
  }, [refresh]);

  const close = useCallback(() => setIsOpen(false), []);

  const value = useMemo<CartUIValue>(() => ({ open, close }), [open, close]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setIsOpen(false);
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [isOpen]);

  async function mutate(action: () => Promise<unknown>) {
    setBusy(true);
    await action();
    await refresh();
    setBusy(false);
  }

  function changeQuantity(itemId: string, quantity: number) {
    const form = new FormData();
    form.set("itemId", itemId);
    form.set("quantity", String(quantity));
    return mutate(() => updateCartItemAction({ error: null }, form));
  }

  function removeLine(itemId: string) {
    const form = new FormData();
    form.set("itemId", itemId);
    return mutate(() => removeCartItemAction(form));
  }

  function swapVariant(itemId: string, newVariantId: string) {
    const form = new FormData();
    form.set("itemId", itemId);
    form.set("newVariantId", newVariantId);
    return mutate(() => swapCartItemVariantAction({ error: null }, form));
  }

  function quickAdd(variantId: string) {
    const form = new FormData();
    form.set("variantId", variantId);
    form.set("quantity", "1");
    return mutate(() => addToCartAction({ error: null }, form));
  }

  function applyCode() {
    if (!code.trim()) return;
    const form = new FormData();
    form.set("code", code.trim());
    return mutate(async () => {
      await applyDiscountAction({ error: null }, form);
      setCode("");
    });
  }

  const threshold = data?.freeShippingThresholdCents ?? 0;
  const remaining = data?.remainingForFreeShippingCents ?? 0;
  const progress = threshold > 0 ? Math.min(100, Math.round(((threshold - remaining) / threshold) * 100)) : 100;
  const isEmpty = !!data && data.lines.length === 0;

  const panel = (
    <AnimatePresence>
      {isOpen && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[100]">
          <div className="absolute inset-0 bg-ink/50" onClick={close} aria-hidden />

          <motion.aside
            initial={isDesktop ? { x: "100%" } : { y: "100%" }}
            animate={isDesktop ? { x: 0 } : { y: 0 }}
            exit={isDesktop ? { x: "100%" } : { y: "100%" }}
            transition={{ type: "spring", damping: 30, stiffness: 300 }}
            role="dialog"
            aria-modal="true"
            aria-label="Panier"
            className={cn(
              "absolute flex w-full flex-col bg-paper",
              isDesktop ? "inset-y-0 right-0 h-full max-w-[26rem]" : "inset-x-0 bottom-0 max-h-[88vh] rounded-t-3xl"
            )}
          >
            {!isDesktop && <div className="mx-auto mt-3 h-1 w-10 shrink-0 rounded-full bg-line" aria-hidden />}
            <header className="flex items-center justify-between px-6 pb-4 pt-6">
              <h2 className="nxt-display text-2xl">Panier{data && data.itemCount > 0 ? ` (${data.itemCount})` : ""}</h2>
              <button onClick={close} aria-label="Fermer le panier" className="nxt-focus -mr-1 p-1 transition-opacity hover:opacity-60">
                <X size={26} strokeWidth={1.75} />
              </button>
            </header>

            <div className="flex-1 overflow-y-auto px-6 pb-6">
              {/* CODE PROMO */}
              <div className="mb-6">
                {data?.discountCode ? (
                  <div className="flex items-center justify-between rounded-xl border border-success/40 bg-success/5 px-4 py-3">
                    <span className="text-sm">
                      Code <strong>{data.discountCode}</strong> appliqué
                    </span>
                    <button
                      disabled={busy}
                      onClick={() => mutate(() => removeDiscountAction())}
                      className="nxt-focus text-xs font-semibold uppercase text-muted hover:text-danger disabled:opacity-40"
                    >
                      Retirer
                    </button>
                  </div>
                ) : (
                  <>
                    <label htmlFor="cart-code" className="mb-1.5 block text-xs font-medium text-muted">
                      Insérer un code
                    </label>
                    <div className="flex gap-2">
                      <input
                        id="cart-code"
                        value={code}
                        onChange={(e) => setCode(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && applyCode()}
                        placeholder="Code"
                        className="nxt-focus h-11 flex-1 rounded-xl border border-line bg-paper px-4 text-sm placeholder:text-muted focus-visible:border-ink"
                      />
                      <Button type="button" onClick={applyCode} disabled={busy || !code.trim()} className="px-6">
                        Appliquer
                      </Button>
                    </div>
                    {data?.discountError && <p className="mt-1.5 text-xs text-danger">{data.discountError}</p>}
                  </>
                )}
              </div>

              {/* LIVRAISON OFFERTE */}
              {data && threshold > 0 && (
                <div className="mb-6">
                  <p className="text-sm text-ink">
                    {remaining > 0 ? (
                      <>
                        Plus que <strong>{formatMoney(remaining)}</strong> pour bénéficier de la livraison gratuite !
                      </>
                    ) : (
                      <strong className="text-success">Livraison gratuite débloquée !</strong>
                    )}
                  </p>
                  <div className="mt-3 flex items-center gap-2">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-mist">
                      <div className="h-full rounded-full bg-ink transition-all duration-500" style={{ width: `${progress}%` }} />
                    </div>
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                        remaining > 0 ? "bg-mist text-muted" : "bg-ink text-paper"
                      }`}
                    >
                      <Package size={14} strokeWidth={2} />
                    </span>
                  </div>
                  {data.standardShippingCents > 0 && (
                    <p className="mt-2 text-sm text-muted">Frais de port en France : {formatMoney(data.standardShippingCents)}</p>
                  )}
                </div>
              )}

              {/* CONTENU */}
              {!data ? (
                <p className="py-10 text-center text-sm text-muted">Chargement…</p>
              ) : isEmpty ? (
                <div className="rounded-2xl bg-bone px-6 py-12 text-center">
                  <ShoppingBag size={36} strokeWidth={1.5} className="mx-auto text-ink" />
                  <p className="nxt-display mt-5 text-2xl">Ton panier est vide.</p>
                  <p className="mt-2 text-sm text-muted">Découvre le premier drop NXT.</p>
                  <ButtonLink href="/shop" onClick={close} variant="accent" size="lg" className="mt-6 w-full">
                    Vers les produits
                  </ButtonLink>
                </div>
              ) : (
                <div className="divide-y divide-line">
                  {data.lines.map((line) => (
                    <div key={line.itemId} className="flex gap-4 py-5 first:pt-0">
                      <Link
                        href={`/products/${line.productSlug}`}
                        onClick={close}
                        className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-bone"
                      >
                        {line.imageUrl && <Image src={line.imageUrl} alt={line.productName} fill sizes="80px" className="object-cover" />}
                      </Link>

                      <div className="flex flex-1 flex-col justify-between">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <Link href={`/products/${line.productSlug}`} onClick={close} className="text-sm font-semibold hover:underline">
                              {line.productName}
                            </Link>
                            {line.variantTitle && <p className="mt-0.5 text-sm text-muted">{line.variantTitle}</p>}
                            {line.upsell && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => swapVariant(line.itemId, line.upsell!.variantId)}
                                className="nxt-focus mt-1 text-xs font-semibold text-ink underline decoration-accent decoration-2 underline-offset-2 hover:text-muted disabled:opacity-40"
                              >
                                {line.upsell.title} · -{line.upsell.savingPct}% d&apos;économie
                              </button>
                            )}
                          </div>
                          <span className="whitespace-nowrap text-sm font-bold">{formatMoney(line.priceCents * line.quantity)}</span>
                        </div>

                        <div className="flex items-center justify-between">
                          <div className="flex items-center rounded-full border border-line">
                            <button
                              disabled={busy}
                              onClick={() => changeQuantity(line.itemId, line.quantity - 1)}
                              aria-label="Diminuer la quantité"
                              className="nxt-focus flex h-9 w-9 items-center justify-center rounded-full hover:bg-bone disabled:opacity-40"
                            >
                              <Minus size={14} />
                            </button>
                            <span className="w-7 text-center text-sm font-semibold">{line.quantity}</span>
                            <button
                              disabled={busy || line.quantity >= line.availableStock}
                              onClick={() => changeQuantity(line.itemId, line.quantity + 1)}
                              aria-label="Augmenter la quantité"
                              className="nxt-focus flex h-9 w-9 items-center justify-center rounded-full hover:bg-bone disabled:opacity-30"
                            >
                              <Plus size={14} />
                            </button>
                          </div>
                          <button
                            disabled={busy}
                            onClick={() => removeLine(line.itemId)}
                            className="nxt-focus text-xs text-muted underline underline-offset-2 hover:text-danger disabled:opacity-40"
                          >
                            Retirer
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* SUGGESTIONS — ajout en un clic, sans quitter le panier */}
              {data && data.suggestions.length > 0 && (
                <div className="mt-8">
                  <h3 className="nxt-display mb-4 text-lg">Vos favoris à emporter</h3>
                  <div className="-mx-6 flex gap-3 overflow-x-auto px-6 pb-2">
                    {data.suggestions.map((s) => (
                      <SuggestionCard key={s.productId} suggestion={s} busy={busy} onAdd={quickAdd} onNavigate={close} />
                    ))}
                  </div>
                </div>
              )}
            </div>

            {data && !isEmpty && (
              <footer className="shrink-0 border-t border-line px-6 py-3">
                {data.discountCents > 0 && (
                  <div className="flex items-center justify-between text-xs text-success">
                    <span>Réduction</span>
                    <span>-{formatMoney(data.discountCents)}</span>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted">Sous-total</span>
                  <span className="nxt-display text-base">{formatMoney(data.subtotalCents - data.discountCents)}</span>
                </div>
                {data.xpEarned > 0 && (
                  <p className="mt-1 text-xs font-semibold">
                    <span className="mr-1.5 inline-block rounded-full bg-accent px-2 py-0.5 text-[11px] text-ink">+{data.xpEarned} XP</span>
                    avec cette commande
                  </p>
                )}
                <p className="mb-2 mt-1 text-[11px] text-muted">Frais de port calculés au paiement.</p>
                <ButtonLink href="/checkout" onClick={close} size="md" className="w-full">
                  Passer commande
                </ButtonLink>
                <button
                  onClick={close}
                  className="nxt-focus mt-1.5 w-full text-[11px] font-semibold uppercase tracking-wide text-muted hover:text-ink"
                >
                  Continuer mes achats
                </button>
              </footer>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );

  return (
    <CartUIContext.Provider value={value}>
      {children}
      {typeof document === "undefined" ? null : createPortal(panel, document.body)}
    </CartUIContext.Provider>
  );
}

function SuggestionCard({
  suggestion,
  busy,
  onAdd,
  onNavigate,
}: {
  suggestion: CartSuggestion;
  busy: boolean;
  onAdd: (variantId: string) => void;
  onNavigate: () => void;
}) {
  const { variants, name, slug } = suggestion;
  const [selectedId, setSelectedId] = useState(variants[0].id);
  const selected = variants.find((v) => v.id === selectedId) ?? variants[0];

  return (
    <div className="w-56 shrink-0 rounded-xl border border-line p-3">
      <div className="flex gap-3">
        <Link href={`/products/${slug}`} onClick={onNavigate} className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-bone">
          {selected.imageUrl && <Image src={selected.imageUrl} alt={name} fill sizes="64px" className="object-cover" />}
        </Link>
        <div className="min-w-0 flex-1">
          <Link href={`/products/${slug}`} onClick={onNavigate} className="line-clamp-2 text-sm font-semibold hover:underline">
            {name}
          </Link>
          <p className="mt-1.5 text-sm font-bold">{formatMoney(selected.priceCents)}</p>
        </div>
      </div>

      <div className="mt-3 flex items-center gap-2">
        {variants.length > 1 ? (
          <select
            value={selected.id}
            onChange={(e) => setSelectedId(e.target.value)}
            aria-label={`Choisir la variante de ${name}`}
            className="nxt-focus h-9 min-w-0 flex-1 truncate rounded-lg border border-line bg-paper px-2 text-xs"
          >
            {variants.map((v) => (
              <option key={v.id} value={v.id}>
                {v.title ?? name}
              </option>
            ))}
          </select>
        ) : (
          <p className="min-w-0 flex-1 truncate text-xs text-muted">{selected.title}</p>
        )}
        <button
          disabled={busy}
          onClick={() => onAdd(selected.id)}
          aria-label={`Ajouter ${name}${selected.title ? ` (${selected.title})` : ""} au panier`}
          className="nxt-focus flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent text-ink transition-transform hover:scale-105 disabled:opacity-40"
        >
          <Plus size={16} strokeWidth={2.5} />
        </button>
      </div>
    </div>
  );
}
