"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import { Minus, Plus, X } from "lucide-react";
import { formatMoney } from "@/lib/money";
import { removeCartItemAction, swapCartItemVariantAction, updateCartItemAction } from "@/modules/cart/actions";
import type { CartLineDisplay } from "@/modules/cart/queries";

export function CartLineRow({ line }: { line: CartLineDisplay }) {
  const formRef = useRef<HTMLFormElement>(null);
  const updateWithQuantity = updateCartItemAction.bind(null, undefined as never);
  const swapVariant = swapCartItemVariantAction.bind(null, undefined as never);

  return (
    <div className="flex gap-4 border-b border-line py-6">
      <Link href={`/products/${line.productSlug}`} className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-bone">
        {line.imageUrl && <Image src={line.imageUrl} alt={line.productName} fill sizes="96px" className="object-cover" />}
      </Link>

      <div className="flex flex-1 flex-col justify-between">
        <div className="flex items-start justify-between gap-2">
          <div>
            <Link href={`/products/${line.productSlug}`} className="text-sm font-semibold hover:underline">
              {line.productName}
            </Link>
            {line.variantTitle && <p className="text-xs text-muted">{line.variantTitle}</p>}
            {line.upsell && (
              <form
                action={async (formData) => {
                  await swapVariant(formData);
                }}
              >
                <input type="hidden" name="itemId" value={line.itemId} />
                <input type="hidden" name="newVariantId" value={line.upsell.variantId} />
                <button
                  type="submit"
                  className="nxt-focus mt-1 text-xs font-semibold text-ink underline decoration-accent decoration-2 underline-offset-2 hover:text-muted"
                >
                  {line.upsell.title} · -{line.upsell.savingPct}% d&apos;économie
                </button>
              </form>
            )}
          </div>
          <span className="text-sm font-semibold">{formatMoney(line.priceCents * line.quantity)}</span>
        </div>

        <div className="flex items-center justify-between">
          <form
            ref={formRef}
            action={async (formData) => {
              await updateWithQuantity(formData);
            }}
            className="flex items-center border border-line"
          >
            <input type="hidden" name="itemId" value={line.itemId} />
            <button
              type="submit"
              name="quantity"
              value={Math.max(0, line.quantity - 1)}
              aria-label="Diminuer la quantité"
              className="nxt-focus flex h-9 w-9 items-center justify-center hover:bg-bone"
            >
              <Minus size={14} />
            </button>
            <span className="w-6 text-center text-sm font-semibold">{line.quantity}</span>
            <button
              type="submit"
              name="quantity"
              value={Math.min(line.availableStock, line.quantity + 1)}
              disabled={line.quantity >= line.availableStock}
              aria-label="Augmenter la quantité"
              className="nxt-focus flex h-9 w-9 items-center justify-center hover:bg-bone disabled:opacity-30"
            >
              <Plus size={14} />
            </button>
          </form>

          <form action={removeCartItemAction}>
            <input type="hidden" name="itemId" value={line.itemId} />
            <button type="submit" className="nxt-focus flex items-center gap-1 text-xs text-muted hover:text-danger">
              <X size={14} /> Retirer
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
