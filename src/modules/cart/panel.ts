"use server";

import { cookies } from "next/headers";
import { DISCOUNT_COOKIE } from "@/lib/constants";
import { computeCartTotals } from "./pricing";
import { getCartLines, type CartLineDisplay } from "./queries";
import { getCurrentCart } from "./service";
import { listProducts } from "@/modules/catalog/queries";
import type { ProductCard } from "@/modules/catalog/types";

export type CartPanelData = {
  lines: CartLineDisplay[];
  itemCount: number;
  subtotalCents: number;
  discountCents: number;
  totalCents: number;
  freeShippingThresholdCents: number;
  remainingForFreeShippingCents: number;
  suggestions: ProductCard[];
};

/**
 * Données du panneau panier, chargées à l'ouverture seulement : inutile de
 * payer ces requêtes sur chaque page alors que le panneau est fermé.
 */
export async function getCartPanelAction(): Promise<CartPanelData> {
  const { cartId, customerId } = await getCurrentCart();
  const cookieStore = await cookies();
  const discountCode = cookieStore.get(DISCOUNT_COOKIE)?.value ?? null;

  const [lines, totals] = await Promise.all([
    getCartLines(cartId),
    computeCartTotals(cartId, { discountCode, customerId }),
  ]);

  // Suggestions pour le panier moyen : des produits absents du panier.
  const inCart = new Set(lines.map((l) => l.productSlug));
  const { products } = await listProducts({ sort: "newest", limit: 8 });
  const suggestions = products.filter((p) => !inCart.has(p.slug)).slice(0, 2);

  return {
    lines,
    itemCount: lines.reduce((sum, l) => sum + l.quantity, 0),
    subtotalCents: totals.subtotalCents,
    discountCents: totals.discountCents,
    totalCents: totals.totalCents,
    freeShippingThresholdCents: totals.freeShippingThresholdCents,
    remainingForFreeShippingCents: Math.max(0, totals.freeShippingThresholdCents - totals.subtotalCents),
    suggestions,
  };
}
