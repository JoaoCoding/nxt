"use server";

import { cookies } from "next/headers";
import { DISCOUNT_COOKIE } from "@/lib/constants";
import { createServiceClient } from "@/lib/supabase/server";
import { getProductCardImages, getShippingSettings } from "@/modules/content/settings";
import { xpForCents } from "@/lib/loyalty";
import { computeCartTotals } from "./pricing";
import { getCartLines, type CartLineDisplay } from "./queries";
import { getCurrentCart } from "./service";

export type SuggestionVariant = {
  id: string;
  title: string | null;
  priceCents: number;
  imageUrl: string | null;
};

export type CartSuggestion = {
  productId: string;
  name: string;
  slug: string;
  /** Variantes achetables ; la première est présélectionnée. */
  variants: SuggestionVariant[];
};

export type CartPanelData = {
  lines: CartLineDisplay[];
  itemCount: number;
  subtotalCents: number;
  discountCents: number;
  /** XP de fidélité que cette commande rapportera. */
  xpEarned: number;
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
  const [{ data }, cardImages] = await Promise.all([
    db
      .from("products")
      .select(
        "id, name, slug, product_variants(id, title, price_cents, available_stock, is_active, position), product_images(url, position, variant_id)"
      )
      .eq("status", "active")
      .limit(8),
    getProductCardImages(),
  ]);

  const rows = (data ?? []) as unknown as {
    id: string;
    name: string;
    slug: string;
    product_variants: { id: string; title: string | null; price_cents: number; available_stock: number; is_active: boolean; position: number }[];
    product_images: { url: string; position: number; variant_id: string | null }[];
  }[];

  return rows
    .filter((p) => !excludedSlugs.has(p.slug))
    .map((p) => {
      const images = [...(p.product_images ?? [])].sort((a, b) => a.position - b.position);
      const cover = cardImages[p.id];
      const genericImage = images.find((i) => !i.variant_id) ?? images[0] ?? null;
      const variants: SuggestionVariant[] = (p.product_variants ?? [])
        .filter((v) => v.is_active && v.available_stock > 0 && v.price_cents > 0)
        .sort((a, b) => a.position - b.position)
        .map((v) => ({
          id: v.id,
          title: v.title,
          priceCents: v.price_cents,
          // Première image de la variante ; à défaut, couverture de la boutique puis image générique.
          imageUrl: images.find((i) => i.variant_id === v.id)?.url ?? cover ?? genericImage?.url ?? null,
        }));

      return { productId: p.id, name: p.name, slug: p.slug, variants };
    })
    .filter((s) => s.variants.length > 0)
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
    xpEarned: xpForCents(totals.subtotalCents - totals.discountCents),
    totalCents: totals.totalCents,
    discountCode: totals.discountCode,
    discountError: totals.discountError,
    freeShippingThresholdCents: totals.freeShippingThresholdCents,
    remainingForFreeShippingCents: Math.max(0, totals.freeShippingThresholdCents - totals.subtotalCents),
    standardShippingCents: shipping.standardCents,
    suggestions,
  };
}
