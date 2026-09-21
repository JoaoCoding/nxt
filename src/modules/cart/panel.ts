"use server";

import { cookies } from "next/headers";
import { DISCOUNT_COOKIE } from "@/lib/constants";
import { createServiceClient } from "@/lib/supabase/server";
import { getShippingSettings } from "@/modules/content/settings";
import { computeCartTotals } from "./pricing";
import { getCartLines, type CartLineDisplay } from "./queries";
import { getCurrentCart } from "./service";

export type CartSuggestion = {
  productId: string;
  name: string;
  slug: string;
  imageUrl: string | null;
  priceCents: number;
  variantId: string | null;
  variantTitle: string | null;
  unitNote: string | null;
};

export type CartPanelData = {
  lines: CartLineDisplay[];
  itemCount: number;
  subtotalCents: number;
  discountCents: number;
  totalCents: number;
  discountCode: string | null;
  discountError: string | null;
  freeShippingThresholdCents: number;
  remainingForFreeShippingCents: number;
  standardShippingCents: number;
  suggestions: CartSuggestion[];
};

/** Produits à suggérer, avec la variante par défaut pour l'ajout en un clic. */
async function loadSuggestions(excludedSlugs: Set<string>): Promise<CartSuggestion[]> {
  const db = createServiceClient();
  const { data } = await db
    .from("products")
    .select(
      "id, name, slug, product_variants(id, title, price_cents, available_stock, is_active, position), product_images(url, position)"
    )
    .eq("status", "active")
    .limit(8);

  const rows = (data ?? []) as unknown as {
    id: string;
    name: string;
    slug: string;
    product_variants: { id: string; title: string | null; price_cents: number; available_stock: number; is_active: boolean; position: number }[];
    product_images: { url: string; position: number }[];
  }[];

  return rows
    .filter((p) => !excludedSlugs.has(p.slug))
    .map((p) => {
      const variants = (p.product_variants ?? [])
        .filter((v) => v.is_active && v.available_stock > 0 && v.price_cents > 0)
        .sort((a, b) => a.position - b.position);
      const variant = variants[0] ?? null;
      const image = [...(p.product_images ?? [])].sort((a, b) => a.position - b.position)[0] ?? null;

      return {
        productId: p.id,
        name: p.name,
        slug: p.slug,
        imageUrl: image?.url ?? null,
        priceCents: variant?.price_cents ?? 0,
        variantId: variant?.id ?? null,
        variantTitle: variant?.title ?? null,
        unitNote: variants.length > 1 ? `${variants.length} formats` : null,
      };
    })
    .filter((s) => s.variantId !== null)
    .slice(0, 6);
}

/**
 * Données du panneau panier, chargées à l'ouverture seulement : inutile de
 * payer ces requêtes sur chaque page alors que le panneau est fermé.
 */
export async function getCartPanelAction(): Promise<CartPanelData> {
  const { cartId, customerId } = await getCurrentCart();
  const cookieStore = await cookies();
  const discountCode = cookieStore.get(DISCOUNT_COOKIE)?.value ?? null;

  const [lines, totals, shipping] = await Promise.all([
    getCartLines(cartId),
    computeCartTotals(cartId, { discountCode, customerId }),
    getShippingSettings(),
  ]);

  const suggestions = await loadSuggestions(new Set(lines.map((l) => l.productSlug)));

  return {
    lines,
    itemCount: lines.reduce((sum, l) => sum + l.quantity, 0),
    subtotalCents: totals.subtotalCents,
    discountCents: totals.discountCents,
    totalCents: totals.totalCents,
    discountCode: totals.discountCode,
    discountError: totals.discountError,
    freeShippingThresholdCents: totals.freeShippingThresholdCents,
    remainingForFreeShippingCents: Math.max(0, totals.freeShippingThresholdCents - totals.subtotalCents),
    standardShippingCents: shipping.standardCents,
    suggestions,
  };
}
