"use client";

import { useMemo, useState, useActionState } from "react";
import { Minus, Plus } from "lucide-react";
import { addToCartAction, type CartActionState } from "@/modules/cart/actions";
import { Button } from "@/components/ui/button";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";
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

  const selectedVariant = useMemo(() => {
    const selectedIds = Object.values(selection);
    return product.variants.find((v) => selectedIds.every((id) => v.optionValueIds.includes(id)));
  }, [selection, product.variants]);

  const isOutOfStock = !selectedVariant || (selectedVariant.availableStock <= 0 && !selectedVariant.allowPreorder);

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
                    "nxt-focus min-w-11 rounded-full border px-4 py-2 text-sm font-semibold transition-colors",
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

      <div className="flex items-center gap-4">
        <div className="flex items-center rounded-full border border-line">
          <button
            type="button"
            aria-label="Diminuer la quantité"
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            className="nxt-focus flex h-11 w-11 items-center justify-center rounded-full hover:bg-bone"
          >
            <Minus size={16} />
          </button>
          <span className="w-8 text-center text-sm font-semibold">{quantity}</span>
          <button
            type="button"
            aria-label="Augmenter la quantité"
            onClick={() => setQuantity((q) => Math.min(99, q + 1))}
            className="nxt-focus flex h-11 w-11 items-center justify-center rounded-full hover:bg-bone"
          >
            <Plus size={16} />
          </button>
        </div>
        {selectedVariant && (
          <span className="text-sm text-muted">
            {selectedVariant.availableStock > 0
              ? `${selectedVariant.availableStock} en stock`
              : selectedVariant.allowPreorder
                ? "Disponible en précommande"
                : "Épuisé"}
          </span>
        )}
      </div>

      <Button type="submit" size="lg" variant={isOutOfStock ? "subtle" : "volt"} disabled={isOutOfStock || pending} className="w-full">
        {pending
          ? "Ajout en cours…"
          : isOutOfStock
            ? "Indisponible"
            : selectedVariant && selectedVariant.availableStock <= 0
              ? `Précommander — ${formatMoney(selectedVariant.priceCents)}`
              : `Ajouter au panier — ${formatMoney(selectedVariant?.priceCents ?? product.priceFromCents)}`}
      </Button>

      {state.error && <p className="text-sm text-danger">{state.error}</p>}
      {state.success && <p className="text-sm text-success">Ajouté au panier.</p>}
    </form>
  );
}
