"use client";

import { useEffect, useMemo, useState, useActionState } from "react";
import { Minus, Plus } from "lucide-react";
import { addToCartAction, type CartActionState } from "@/modules/cart/actions";
import { Button } from "@/components/ui/button";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";
import { useCartUI } from "./cart-ui";
import type { ProductDetail } from "@/modules/catalog/types";

const initialState: CartActionState = { error: null };

export function AddToCartForm({ product }: { product: ProductDetail }) {
  const [selection, setSelection] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    for (const option of product.options) {
      const firstAvailable = option.values.find((v) =>
        product.variants.some((variant) => variant.optionValueIds.includes(v.id) && variant.availableStock > 0)
      );
      initial[option.id] = (firstAvailable ?? option.values[0])?.id;
    }
    return initial;
  });
  const [quantity, setQuantity] = useState(1);
  const [state, formAction, pending] = useActionState(addToCartAction, initialState);
  const cartUI = useCartUI();

  // Ouvre le panneau dès que l'ajout a réussi : c'est le moment où le client
  // est le plus réceptif à une suggestion ou au seuil de livraison offerte.
  // On dépend de l'objet d'état, pas du booléen : deux ajouts successifs
  // renvoient tous deux success=true, et le panneau doit se rouvrir à chaque fois.
  useEffect(() => {
    if (state.success) cartUI.open();
  }, [state, cartUI]);

  const selectedVariant = useMemo(() => {
    const selectedIds = Object.values(selection);
    return product.variants.find((v) => selectedIds.every((id) => v.optionValueIds.includes(id)));
  }, [selection, product.variants]);

  const isOutOfStock = !selectedVariant || (selectedVariant.availableStock <= 0 && !selectedVariant.allowPreorder);
  // Variante sans prix : fiche incomplète. Le serveur refuse déjà l'ajout —
  // autant ne pas proposer le bouton ni annoncer un montant.
  const isUnpriced = !selectedVariant || selectedVariant.priceCents <= 0;
  const canBuy = !isUnpriced && !isOutOfStock;

  return (
    <form action={formAction} className="flex flex-col gap-6">
      <input type="hidden" name="variantId" value={selectedVariant?.id ?? ""} />
      <input type="hidden" name="quantity" value={quantity} />

      {product.options.map((option) => (
        <div key={option.id}>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">{option.name}</p>
          <div className="flex flex-wrap gap-2">
            {option.values.map((value) => {
              const isSelected = selection[option.id] === value.id;
              const wouldMatchVariant = product.variants.some(
                (v) =>
                  v.optionValueIds.includes(value.id) &&
                  Object.entries(selection).every(([optId, valId]) => optId === option.id || v.optionValueIds.includes(valId))
              );
              return (
                <button
                  key={value.id}
                  type="button"
                  disabled={!wouldMatchVariant}
                  onClick={() => setSelection((prev) => ({ ...prev, [option.id]: value.id }))}
                  className={cn(
                    "nxt-focus min-w-12 border px-4 py-3 text-sm font-semibold transition-colors",
                    isSelected ? "border-ink bg-ink text-paper" : "border-line text-ink hover:border-ink",
                    !wouldMatchVariant && "cursor-not-allowed opacity-30"
                  )}
                >
                  {value.value}
                </button>
              );
            })}
          </div>
        </div>
      ))}

      <div className={canBuy ? "flex items-center gap-4" : "hidden"}>
        <div className="flex items-center border border-line">
          <button
            type="button"
            aria-label="Diminuer la quantité"
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            className="nxt-focus flex h-11 w-11 items-center justify-center hover:bg-bone"
          >
            <Minus size={16} />
          </button>
          <span className="w-8 text-center text-sm font-semibold">{quantity}</span>
          <button
            type="button"
            aria-label="Augmenter la quantité"
            onClick={() => setQuantity((q) => Math.min(99, q + 1))}
            className="nxt-focus flex h-11 w-11 items-center justify-center hover:bg-bone"
          >
            <Plus size={16} />
          </button>
        </div>
        {selectedVariant && !isUnpriced && (
          <span className="text-sm text-muted">
            {selectedVariant.availableStock > 0
              ? `${selectedVariant.availableStock} en stock`
              : selectedVariant.allowPreorder
                ? "Disponible en précommande"
                : "Épuisé"}
          </span>
        )}
      </div>

      <Button type="submit" size="lg" variant={canBuy ? "primary" : "subtle"} disabled={!canBuy || pending} className="w-full">
        {pending
          ? "Ajout en cours…"
          : !canBuy
            ? "Indisponible"
            : selectedVariant!.availableStock <= 0
              ? `Précommander — ${formatMoney(selectedVariant!.priceCents)}`
              : `Ajouter au panier — ${formatMoney(selectedVariant!.priceCents)}`}
      </Button>

      {state.error && <p className="text-sm text-danger">{state.error}</p>}
    </form>
  );
}
