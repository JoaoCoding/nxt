import "server-only";

import { createServiceClient } from "@/lib/supabase/server";
import { LOYALTY_TIERS, type LoyaltyTier } from "@/lib/constants";
import { registerAutoDiscount, getAutoDiscountsMap } from "@/modules/admin/promotions/auto";
import { getResendClient, EMAIL_FROM } from "@/lib/email/resend";
import { formatMoney } from "@/lib/money";
import { tierForXp, xpForCents } from "@/lib/loyalty";

/** XP rapportée par une commande : hors livraison, après remise, arrondie à l'euro supérieur. */
export function xpForOrder(subtotalCents: number, discountCents: number): number {
  return xpForCents(subtotalCents - discountCents);
}

/** Crédite l'XP d'une commande payée (client connecté uniquement). Idempotent. */
export async function awardXpForOrder(orderId: string): Promise<void> {
  const db = createServiceClient();
  const { data: order } = await db.from("orders").select("customer_id, subtotal_cents, discount_cents").eq("id", orderId).maybeSingle();
  if (!order?.customer_id) return;
  const points = xpForOrder(order.subtotal_cents, order.discount_cents);
  if (points <= 0) return;
  await db.rpc("award_loyalty_points", { p_order_id: orderId, p_customer_id: order.customer_id, p_points: points });
  await grantTierRewards(order.customer_id).catch((e) => console.error("[loyalty] rewards failed", e));
}

const CODE_PREFIX = "CADEAU-";
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

function randomSuffix(length = 6): string {
  let out = "";
  for (let i = 0; i < length; i++) out += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
  return out;
}

/**
 * Offre la carte cadeau de chaque palier atteint et pas encore récompensé : un
 * code de réduction fixe, à usage unique, réservé à l'email du client (cf.
 * getLoyaltyCodeOwner). L'unicité (client, palier) en base fait office de
 * verrou : la ligne est réservée d'abord, le code créé ensuite, et la ligne
 * libérée si le code ne peut pas l'être (réessayé à la prochaine occasion).
 */
export async function grantTierRewards(customerId: string): Promise<void> {
  const db = createServiceClient();
  const [{ data: customer }, { data: txs }] = await Promise.all([
    db.from("customers").select("email, first_name").eq("id", customerId).maybeSingle(),
    db.from("loyalty_transactions").select("points").eq("customer_id", customerId),
  ]);
  if (!customer) return;
  const xp = (txs ?? []).reduce((sum, t) => sum + t.points, 0);

  for (const tier of LOYALTY_TIERS) {
    if (tier.giftCardCents <= 0 || xp < tier.minXp) continue;

    const { data: claimed } = await db
      .from("loyalty_rewards")
      .upsert({ customer_id: customerId, tier_id: tier.id, amount_cents: tier.giftCardCents }, { onConflict: "customer_id,tier_id", ignoreDuplicates: true })
      .select("id");
    if (!claimed || claimed.length === 0) continue; // déjà offerte

    let code: string | null = null;
    for (let attempt = 0; attempt < 5 && !code; attempt++) {
      const candidate = `${CODE_PREFIX}${randomSuffix()}`;
      const { data: discount, error } = await db
        .from("discounts")
        .insert({
          code: candidate,
          type: "fixed",
          amount_cents: tier.giftCardCents,
          min_subtotal_cents: 0,
          applies_to: "all",
          usage_limit: 1,
          usage_limit_per_customer: 1,
          is_active: true,
        })
        .select("id")
        .single();
      if (!error && discount) {
        await registerAutoDiscount(discount.id, { source: "loyalty", note: customer.email });
        await db.from("loyalty_rewards").update({ discount_id: discount.id }).eq("id", claimed[0].id);
        code = candidate;
      }
    }

    if (!code) {
      await db.from("loyalty_rewards").delete().eq("id", claimed[0].id);
      continue;
    }

    const resend = getResendClient();
    await resend?.emails
      .send({
        from: EMAIL_FROM,
        to: customer.email,
        subject: `Palier ${tier.name} atteint : ${formatMoney(tier.giftCardCents)} offerts — NXT`,
        html: `<p>Bravo ${customer.first_name ?? ""}, vous passez ${tier.name} !</p><p>Votre carte cadeau de ${formatMoney(
          tier.giftCardCents
        )} : <strong>${code}</strong></p><p>À saisir au paiement. Personnelle, utilisable une seule fois.</p>`,
      })
      .catch((e) => console.error("[loyalty] reward email failed", e));
  }
}

/** Cartes cadeaux d'un client, avec leur code et si elles ont déjà servi. */
export async function getCustomerRewards(customerId: string) {
  await grantTierRewards(customerId).catch((e) => console.error("[loyalty] catch-up failed", e));
  const db = createServiceClient();
  const { data: rewards } = await db
    .from("loyalty_rewards")
    .select("tier_id, discount_id, amount_cents, created_at")
    .eq("customer_id", customerId)
    .order("created_at", { ascending: true });
  const ids = (rewards ?? []).map((r) => r.discount_id).filter((id): id is string => !!id);
  const { data: discounts } = ids.length ? await db.from("discounts").select("id, code, times_used").in("id", ids) : { data: [] };
  return (rewards ?? []).flatMap((r) => {
    const d = discounts?.find((x) => x.id === r.discount_id);
    return d ? [{ tierId: r.tier_id, amountCents: r.amount_cents, code: d.code, used: d.times_used > 0 }] : [];
  });
}

/** Email propriétaire d'un code fidélité, `null` si ce n'en est pas un (cf. checkout). */
export async function getLoyaltyCodeOwner(code: string): Promise<string | null> {
  const db = createServiceClient();
  const { data } = await db.from("discounts").select("id").ilike("code", code.trim()).maybeSingle();
  if (!data) return null;
  const info = (await getAutoDiscountsMap())[data.id];
  return info?.source === "loyalty" ? (info.note?.toLowerCase() ?? null) : null;
}

/** Retire l'XP au prorata d'un remboursement (cumul Stripe, donc rejouable). */
export async function reverseXpForRefund(orderId: string, refundedCents: number, chargeCents: number): Promise<void> {
  const db = createServiceClient();
  await db.rpc("reverse_loyalty_points", { p_order_id: orderId, p_refunded_cents: refundedCents, p_charge_cents: chargeCents });
}

export async function getLoyaltySummary(customerId: string) {
  const db = createServiceClient();
  const { data } = await db
    .from("loyalty_transactions")
    .select("id, type, points, note, created_at, order_id")
    .eq("customer_id", customerId)
    .order("created_at", { ascending: false });
  const history = data ?? [];
  const xp = Math.max(0, history.reduce((sum, t) => sum + t.points, 0));
  return { xp, history, ...tierForXp(xp) };
}

/** Avantages du palier du client, appliqués au panier (cf. modules/cart/pricing.ts). */
export async function getCustomerPerks(customerId?: string | null): Promise<Pick<LoyaltyTier, "freeShippingFromCents">> {
  if (!customerId) return { freeShippingFromCents: null };
  const db = createServiceClient();
  const { data } = await db.from("loyalty_transactions").select("points").eq("customer_id", customerId);
  const xp = Math.max(0, (data ?? []).reduce((sum, t) => sum + t.points, 0));
  return tierForXp(xp).tier;
}
