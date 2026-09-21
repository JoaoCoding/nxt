"use client";

import Image from "next/image";
import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { Minus, Plus, X } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { formatMoney } from "@/lib/money";
import { getCartPanelAction, type CartPanelData } from "@/modules/cart/panel";
import { removeCartItemAction, updateCartItemAction } from "@/modules/cart/actions";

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

  const refresh = useCallback(async () => {
    setData(await getCartPanelAction());
  }, []);

  const open = useCallback(() => {
    setIsOpen(true);
    void refresh();
  }, [refresh]);

  const close = useCallback(() => setIsOpen(false), []);

  // Valeur mémoïsée : sans ça, chaque rendu du provider fournirait un nouvel
  // objet et relancerait les effets des consommateurs.
  const value = useMemo<CartUIValue>(() => ({ open, close }), [open, close]);

  // Fermeture au clavier, et blocage du défilement de la page derrière.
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
    const formData = new FormData();
    formData.set("itemId", itemId);
    formData.set("quantity", String(quantity));
    return mutate(() => updateCartItemAction({ error: null }, formData));
  }

  function removeLine(itemId: string) {
    const formData = new FormData();
    formData.set("itemId", itemId);
    return mutate(() => removeCartItemAction(formData));
  }

  const threshold = data?.freeShippingThresholdCents ?? 0;
  const remaining = data?.remainingForFreeShippingCents ?? 0;
  const progress = threshold > 0 ? Math.min(100, Math.round(((threshold - remaining) / threshold) * 100)) : 100;

  /**
   * Monté par portail sur <body> : posé dans l'arbre de la page, le panneau
   * subirait tout ancêtre créant un contexte d'empilement ou un bloc conteneur
   * (`transform`, `filter`, `contain`…), ce qui le fait passer sous l'en-tête
   * ou se positionner de travers malgré `position: fixed`.
   */
  const panel = (
    <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100]"
          >
            {/* Voile en couche distincte : le porter sur le conteneur le
                rendrait aria-hidden, et le panneau lui-même deviendrait
                invisible pour les lecteurs d'écran. */}
            <div className="absolute inset-0 bg-ink/50" onClick={close} aria-hidden />

            <motion.aside
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 30, stiffness: 300 }}
              role="dialog"
              aria-modal="true"
              aria-label="Panier"
              className="absolute inset-y-0 right-0 flex h-full w-full max-w-md flex-col bg-paper"
            >
              <header className="flex items-center justify-between border-b border-line px-5 py-4">
                <h2 className="nxt-display text-lg">
                  Panier{data ? ` (${data.itemCount})` : ""}
                </h2>
                <button onClick={close} aria-label="Fermer le panier" className="nxt-focus p-1 transition-opacity hover:opacity-60">
                  <X size={22} />
                </button>
              </header>

              {/* Jauge de livraison offerte — principal levier de panier moyen */}
              {data && threshold > 0 && (
                <div className="border-b border-line px-5 py-4">
                  {remaining > 0 ? (
                    <p className="text-xs text-muted">
                      Plus que <strong className="text-ink">{formatMoney(remaining)}</strong> pour la livraison offerte
                    </p>
                  ) : (
                    <p className="text-xs font-semibold text-success">Livraison offerte débloquée</p>
                  )}
                  <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-mist">
                    <div className="h-full rounded-full bg-ink transition-all duration-500" style={{ width: `${progress}%` }} />
                  </div>
                </div>
              )}

              <div className="flex-1 overflow-y-auto px-5">
                {!data ? (
                  <p className="py-10 text-center text-sm text-muted">Chargement…</p>
                ) : data.lines.length === 0 ? (
                  <div className="py-16 text-center">
                    <p className="nxt-display text-lg">Votre panier est vide</p>
                    <p className="mt-1 text-sm text-muted">Découvrez le premier drop NXT.</p>
                    <ButtonLink href="/shop" onClick={close} className="mt-6">
                      Voir le shop
                    </ButtonLink>
                  </div>
                ) : (
                  <div className="divide-y divide-line">
                    {data.lines.map((line) => (
                      <div key={line.itemId} className="flex gap-3 py-4">
                        <Link
                          href={`/products/${line.productSlug}`}
                          onClick={close}
                          className="relative h-20 w-16 shrink-0 overflow-hidden rounded-lg bg-bone"
                        >
                          {line.imageUrl && <Image src={line.imageUrl} alt={line.productName} fill sizes="64px" className="object-cover" />}
                        </Link>

                        <div className="flex flex-1 flex-col justify-between">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <Link href={`/products/${line.productSlug}`} onClick={close} className="text-sm font-semibold hover:underline">
                                {line.productName}
                              </Link>
                              {line.variantTitle && <p className="text-xs text-muted">{line.variantTitle}</p>}
                            </div>
                            <span className="text-sm font-semibold">{formatMoney(line.priceCents * line.quantity)}</span>
                          </div>

                          <div className="flex items-center justify-between">
                            <div className="flex items-center border border-line">
                              <button
                                disabled={busy}
                                onClick={() => changeQuantity(line.itemId, line.quantity - 1)}
                                aria-label="Diminuer la quantité"
                                className="nxt-focus flex h-8 w-8 items-center justify-center hover:bg-bone disabled:opacity-40"
                              >
                                <Minus size={14} />
                              </button>
                              <span className="w-7 text-center text-sm font-semibold">{line.quantity}</span>
                              <button
                                disabled={busy || line.quantity >= line.availableStock}
                                onClick={() => changeQuantity(line.itemId, line.quantity + 1)}
                                aria-label="Augmenter la quantité"
                                className="nxt-focus flex h-8 w-8 items-center justify-center hover:bg-bone disabled:opacity-30"
                              >
                                <Plus size={14} />
                              </button>
                            </div>
                            <button
                              disabled={busy}
                              onClick={() => removeLine(line.itemId)}
                              className="nxt-focus text-xs text-muted hover:text-danger disabled:opacity-40"
                            >
                              Retirer
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}

                    {/* Suggestions — panier moyen */}
                    {data.suggestions.length > 0 && (
                      <div className="py-5">
                        <p className="nxt-label mb-3 text-muted">Compléter la commande</p>
                        <div className="flex flex-col gap-3">
                          {data.suggestions.map((product) => (
                            <Link
                              key={product.id}
                              href={`/products/${product.slug}`}
                              onClick={close}
                              className="flex items-center gap-3 hover:opacity-80"
                            >
                              <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-bone">
                                {product.image && (
                                  <Image src={product.image.url} alt={product.image.alt} fill sizes="56px" className="object-cover" />
                                )}
                              </div>
                              <div className="flex-1">
                                <p className="text-sm font-medium">{product.name}</p>
                                <p className="text-xs text-muted">{formatMoney(product.priceFromCents)}</p>
                              </div>
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {data && data.lines.length > 0 && (
                <footer className="border-t border-line px-5 py-4">
                  <div className="mb-3 flex items-center justify-between text-sm">
                    <span className="text-muted">Sous-total</span>
                    <span className="font-bold">{formatMoney(data.subtotalCents)}</span>
                  </div>
                  <p className="mb-3 text-xs text-muted">Frais de port et code promo calculés au paiement.</p>
                  <ButtonLink href="/checkout" onClick={close} variant="primary" size="lg" className="w-full">
                    Passer commande
                  </ButtonLink>
                  <button onClick={close} className="nxt-focus mt-3 w-full text-xs font-semibold uppercase tracking-wide text-muted hover:text-ink">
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
      {/* Rien à porter côté serveur ; fermé, le portail ne rend aucun nœud,
          donc l'hydratation reste identique des deux côtés. */}
      {typeof document === "undefined" ? null : createPortal(panel, document.body)}
    </CartUIContext.Provider>
  );
}
