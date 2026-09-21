import "server-only";

import { createServiceClient } from "@/lib/supabase/server";

export type PricedLine = {
  cartItemId: string;
  variantId: string;
  productId: string;
  quantity: number;
  unitPriceCents: number;
  lineTotalCents: number;
  eligibleForDiscount: boolean;
};

export type CartTotals = {
  lines: PricedLine[];
  subtotalCents: number;
  discountCents: number;
  shippingCents: number;
  taxCents: number;
  totalCents: number;
  discountCode: string | null;
  discountId: string | null;
  discountError: string | null;
  freeShippingThresholdCents: number;
};

const FRENCH_VAT_RATE = 0.2; // Prix TTC (taxe incluse) — cf. ARCHITECTURE.md §8 pour l'évolution multi-pays.

/**
 * Calcule les totaux du panier de A à Z côté serveur : c'est la SEULE source
 * de vérité sur les prix. Le client ne peut jamais influencer subtotal/discount/
 * shipping/total — même si un payload manipulé les contient, ils sont ignorés.
 */
export async function computeCartTotals(
  cartId: string | null,
  opts: { discountCode?: string | null; shippingMethod?: "standard" | "express"; customerId?: string | null } = {}
): Promise<CartTotals> {
  const db = createServiceClient();

  const { data: settingsRow } = await db.from("settings").select("value").eq("key", "store").maybeSingle();
  if (!cartId) {
    const emptySettings = (settingsRow?.value ?? {}) as Record<string, number>;
    return {
      lines: [],
      subtotalCents: 0,
      discountCents: 0,
      shippingCents: 0,
      taxCents: 0,
      totalCents: 0,
      discountCode: null,
      discountId: null,
      discountError: null,
      freeShippingThresholdCents: emptySettings.free_shipping_threshold_cents ?? 7000,
    };
  }

  const { data: itemsRaw } = await db
    .from("cart_items")
    .select("id, variant_id, quantity, product_variants(id, product_id, price_cents, is_active, available_stock)")
    .eq("cart_id", cartId);

  const items = itemsRaw as unknown as
    | {
        id: string;
        variant_id: string;
        quantity: number;
        product_variants: { id: string; product_id: string; price_cents: number; is_active: boolean; available_stock: number } | null;
      }[]
    | null;

  const settings = (settingsRow?.value ?? {}) as Record<string, number>;
  const standardShipping = settings.standard_shipping_cents ?? 490;
  const expressShipping = settings.express_shipping_cents ?? 990;
  const freeShippingThreshold = settings.free_shipping_threshold_cents ?? 7000;

  const lines: PricedLine[] = (items ?? [])
    .filter((item) => item.product_variants && item.product_variants.is_active)
    .map((item) => {
      const variant = item.product_variants!;
      const unitPriceCents = variant.price_cents;
      return {
        cartItemId: item.id,
        variantId: item.variant_id,
        productId: variant.product_id,
        quantity: item.quantity,
        unitPriceCents,
        lineTotalCents: unitPriceCents * item.quantity,
        eligibleForDiscount: true,
      };
    });

  const subtotalCents = lines.reduce((sum, l) => sum + l.lineTotalCents, 0);

  let discountCents = 0;
  let discountId: string | null = null;
  let discountError: string | null = null;
  let freeShipping = false;
  const code = opts.discountCode?.trim();

  if (code) {
    const { data: discount } = await db
      .from("discounts")
      .select(
        "id, code, type, percentage, amount_cents, min_subtotal_cents, applies_to, starts_at, ends_at, usage_limit, usage_limit_per_customer, times_used, is_active"
      )
      .ilike("code", code)
      .maybeSingle();

    if (!discount || !discount.is_active) {
      discountError = "Code promo invalide.";
    } else if (new Date(discount.starts_at) > new Date() || (discount.ends_at && new Date(discount.ends_at) < new Date())) {
      discountError = "Ce code promo n'est plus valide.";
    } else if (discount.usage_limit != null && discount.times_used >= discount.usage_limit) {
      discountError = "Ce code promo a atteint sa limite d'utilisation.";
    } else if (subtotalCents < discount.min_subtotal_cents) {
      discountError = `Montant minimum de ${(discount.min_subtotal_cents / 100).toFixed(2)} € requis pour ce code.`;
    } else if (opts.customerId && discount.usage_limit_per_customer != null) {
      const { count } = await db
        .from("discount_redemptions")
        .select("id", { count: "exact", head: true })
        .eq("discount_id", discount.id)
        .eq("customer_id", opts.customerId);
      if ((count ?? 0) >= discount.usage_limit_per_customer) {
        discountError = "Vous avez déjà utilisé ce code promo.";
      }
    }

    if (!discountError && discount) {
      discountId = discount.id;
      if (discount.type === "percentage") {
        discountCents = Math.round((subtotalCents * Number(discount.percentage)) / 100);
      } else if (discount.type === "fixed") {
        discountCents = Math.min(discount.amount_cents ?? 0, subtotalCents);
      } else if (discount.type === "free_shipping") {
        freeShipping = true;
      }
    }
  }

  const method = opts.shippingMethod ?? "standard";
  const baseShipping = method === "express" ? expressShipping : standardShipping;
  const shippingCents = freeShipping || subtotalCents >= freeShippingThreshold ? 0 : baseShipping;

  const taxableAmount = subtotalCents - discountCents;
  const taxCents = Math.round((taxableAmount * FRENCH_VAT_RATE) / (1 + FRENCH_VAT_RATE));

  const totalCents = Math.max(subtotalCents - discountCents + shippingCents, 0);

  return {
    lines,
    subtotalCents,
    discountCents,
    shippingCents,
    taxCents,
    totalCents,
    discountCode: discountId ? code! : null,
    discountId,
    discountError,
    freeShippingThresholdCents: freeShippingThreshold,
  };
}
