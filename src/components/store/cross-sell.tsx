"use client";

import Image from "next/image";
import Link from "next/link";
import { useTransition } from "react";
import { Plus } from "lucide-react";
import { addToCartAction } from "@/modules/cart/actions";
import { formatMoney } from "@/lib/money";
import { useCartUI } from "./cart-ui";
import type { CrossSellItem } from "@/modules/catalog/queries";

/** « Souvent achetés ensemble » : ajout en un clic, puis ouverture du panier. */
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
    <section className="rounded-2xl border border-line p-4">
      <h2 className="mb-3 text-sm font-bold">Complète ta commande</h2>
      <ul className="divide-y divide-line">
        {items.map((item) => (
          <li key={item.variantId} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
            <Link href={`/products/${item.slug}`} className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-bone">
              {item.imageUrl && <Image src={item.imageUrl} alt="" fill sizes="56px" className="object-cover" />}
            </Link>
            <div className="min-w-0 flex-1">
              <Link href={`/products/${item.slug}`} className="block truncate text-sm font-semibold hover:underline">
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
              className="nxt-focus flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ink text-paper transition hover:bg-ink-soft disabled:opacity-40"
            >
              <Plus size={16} />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
