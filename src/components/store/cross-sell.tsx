"use client";

import Image from "next/image";
import Link from "next/link";
import { useTransition } from "react";
import { Plus } from "lucide-react";
import { addToCartAction } from "@/modules/cart/actions";
import { formatMoney } from "@/lib/money";
import { useCartUI } from "./cart-ui";
import type { CrossSellItem } from "@/modules/catalog/queries";

/**
 * « Souvent achetés ensemble » : une carte blanche par produit posée sur le
 * fond noir de la fiche, ajout en un clic puis ouverture du panier.
 */
export function CrossSell({ items }: { items: CrossSellItem[] }) {
  const cartUI = useCartUI();
  const [pending, startTransition] = useTransition();

  if (items.length === 0) return null;

  function add(variantId: string) {
    startTransition(async () => {
      const form = new FormData();
      form.set("variantId", variantId);
      form.set("quantity", "1");
      const result = await addToCartAction({ error: null }, form);
      if (result.success) cartUI.open();
    });
  }

  return (
    <section>
      <h2 className="mb-4 text-lg font-bold text-paper">Souvent achetés ensemble</h2>
      <ul className="flex flex-col gap-2.5">
        {items.map((item) => (
          <li key={item.variantId} className="flex items-center gap-3 rounded-2xl bg-paper p-3 shadow-sm">
            <Link href={`/products/${item.slug}`} className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-bone">
              {item.imageUrl && <Image src={item.imageUrl} alt="" fill sizes="56px" className="object-cover" />}
            </Link>
            <div className="min-w-0 flex-1">
              <Link href={`/products/${item.slug}`} className="block truncate text-sm font-semibold text-ink hover:underline">
                {item.name}
              </Link>
              <p className="text-xs text-muted">
                {item.variantTitle ? `${item.variantTitle} · ` : ""}
                <span className="font-semibold text-ink">{formatMoney(item.priceCents)}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => add(item.variantId)}
              disabled={pending}
              aria-label={`Ajouter ${item.name} au panier`}
              className="nxt-focus flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent text-ink transition hover:brightness-95 disabled:opacity-40"
            >
              <Plus size={16} />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
