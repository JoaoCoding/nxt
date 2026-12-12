"use client";

import { useState, useTransition } from "react";
import { Minus, Plus } from "lucide-react";
import { removeCartItemAction, updateCartItemAction } from "@/modules/cart/actions";

/**
 * Quantité modifiable directement dans le récapitulatif du checkout. Chaque clic met le panier
 * à jour côté serveur puis la page se recalcule (sous-total, livraison offerte, total).
 */
export function CheckoutLineControls({ itemId, quantity, availableStock }: { itemId: string; quantity: number; availableStock: number }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function setQuantity(next: number) {
    setError(null);
    startTransition(async () => {
      const formData = new FormData();
      formData.set("itemId", itemId);
      formData.set("quantity", String(next));
      const result = await updateCartItemAction({ error: null }, formData);
      if (result.error) setError(result.error);
    });
  }

  function remove() {
    setError(null);
    startTransition(async () => {
      const formData = new FormData();
      formData.set("itemId", itemId);
      await removeCartItemAction(formData);
    });
  }

  const atMax = quantity >= availableStock;

  return (
    <div className="mt-3">
      <div className="flex items-center gap-4">
        <div className="flex items-center rounded-full border border-line" aria-busy={pending}>
          <button
            type="button"
            onClick={() => setQuantity(quantity - 1)}
            disabled={pending || quantity <= 1}
            aria-label="Diminuer la quantité"
            className="nxt-focus flex h-9 w-9 items-center justify-center rounded-full hover:bg-bone disabled:opacity-30"
          >
            <Minus size={14} />
          </button>
          <span className="w-7 text-center text-sm font-semibold tabular-nums" aria-live="polite">
            {quantity}
          </span>
          <button
            type="button"
            onClick={() => setQuantity(quantity + 1)}
            disabled={pending || atMax}
            aria-label="Augmenter la quantité"
            className="nxt-focus flex h-9 w-9 items-center justify-center rounded-full hover:bg-bone disabled:opacity-30"
          >
            <Plus size={14} />
          </button>
        </div>

        <button
          type="button"
          onClick={remove}
          disabled={pending}
          className="nxt-focus text-xs text-muted underline-offset-2 hover:text-danger hover:underline disabled:opacity-40"
        >
          Retirer
        </button>
      </div>
      {atMax && !error && <p className="mt-1.5 text-xs text-muted">Stock maximum atteint.</p>}
      {error && (
        <p role="alert" className="mt-1.5 text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
