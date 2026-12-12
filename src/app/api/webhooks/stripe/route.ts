import { NextResponse } from "next/server";
import Stripe from "stripe";
import { stripe } from "@/lib/stripe/client";
import { createServiceClient } from "@/lib/supabase/server";
import { emit } from "@/lib/events";
import { awardXpForOrder, reverseXpForRefund } from "@/modules/loyalty/service";

export const runtime = "nodejs";

/**
 * Décrémente le stock au paiement confirmé — jamais avant, tant que la
 * commande n'était que "pending" (cf. src/modules/checkout/actions.ts). Le
 * stock affiché reste donc toujours exact, au prix d'un risque de survente
 * si deux clients paient au même instant pour la dernière unité : on l'accepte
 * plutôt que de refuser un paiement déjà encaissé, mais on le signale sur la
 * commande pour qu'un humain la traite (rupture à gérer manuellement).
 */
async function commitOrderStock(db: ReturnType<typeof createServiceClient>, orderId: string) {
  const { data: items } = await db.from("order_items").select("variant_id, product_name, quantity").eq("order_id", orderId);
  const oversold: string[] = [];
  for (const item of items ?? []) {
    if (!item.variant_id) continue;
    const { data: ok } = await db.rpc("commit_variant_stock", { p_variant_id: item.variant_id, p_qty: item.quantity, p_order_id: orderId });
    if (!ok) oversold.push(item.product_name);
  }
  if (oversold.length > 0) {
    await db
      .from("orders")
      .update({ internal_note: `Stock insuffisant au paiement pour : ${oversold.join(", ")}. À vérifier avant expédition.` })
      .eq("id", orderId);
  }
}

export async function POST(req: Request) {
  const body = await req.text();
  const signature = req.headers.get("stripe-signature");

  if (!signature) return NextResponse.json({ error: "Missing signature" }, { status: 400 });

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, signature, process.env.STRIPE_WEBHOOK_SECRET!);
  } catch {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  const db = createServiceClient();

  // Idempotence : un événement Stripe ne doit jamais être traité deux fois
  // (Stripe peut renvoyer le même event plusieurs fois).
  const { error: insertError } = await db.from("stripe_events").insert({ id: event.id, type: event.type });
  if (insertError) {
    // Conflit de clé primaire = déjà traité.
    return NextResponse.json({ received: true, duplicate: true });
  }

  switch (event.type) {
    // Paiement embarqué (Stripe Elements) : le PaymentIntent est créé et lié
    // à la commande avant même la saisie de la carte (cf. createCheckoutSessionAction),
    // donc son succès seul confirme le paiement — plus de session Checkout à suivre.
    case "payment_intent.succeeded": {
      const paymentIntent = event.data.object as Stripe.PaymentIntent;
      const orderId = paymentIntent.metadata?.order_id;
      if (!orderId) break;

      const { data: order } = await db.from("orders").select("id, status, discount_id, customer_id, total_cents").eq("id", orderId).maybeSingle();
      if (!order || order.status === "paid") break;

      await commitOrderStock(db, orderId);

      await db
        .from("orders")
        .update({
          status: "paid",
          payment_status: "paid",
          stripe_customer_id: typeof paymentIntent.customer === "string" ? paymentIntent.customer : paymentIntent.customer?.id,
        })
        .eq("id", orderId);

      await db.from("order_status_history").insert({ order_id: orderId, status: "paid", note: "Paiement confirmé via Stripe" });

      if (order.discount_id) {
        await db.rpc("increment_discount_usage", { p_discount_id: order.discount_id });
        await db.from("discount_redemptions").insert({
          discount_id: order.discount_id,
          order_id: orderId,
          customer_id: order.customer_id,
          amount_cents: 0,
        });
      }

      // Un échec de fidélité ne doit jamais faire échouer un paiement déjà encaissé.
      await awardXpForOrder(orderId).catch((e) => console.error("[loyalty] award failed", e));

      await emit({ type: "order.paid", orderId });
      break;
    }

    case "charge.refunded": {
      const charge = event.data.object as Stripe.Charge;
      const paymentIntentId = typeof charge.payment_intent === "string" ? charge.payment_intent : charge.payment_intent?.id;
      if (!paymentIntentId) break;

      const { data: order } = await db
        .from("orders")
        .select("id, total_cents")
        .eq("stripe_payment_intent_id", paymentIntentId)
        .maybeSingle();
      if (!order) break;

      const fullyRefunded = charge.amount_refunded >= charge.amount;
      await db
        .from("orders")
        .update({ status: fullyRefunded ? "refunded" : "partially_refunded", payment_status: fullyRefunded ? "refunded" : "partially_refunded" })
        .eq("id", order.id);

      await db.from("refunds").insert({
        order_id: order.id,
        stripe_refund_id: charge.refunds?.data?.[0]?.id ?? null,
        amount_cents: charge.amount_refunded,
        status: "succeeded",
      });

      await reverseXpForRefund(order.id, charge.amount_refunded, charge.amount).catch((e) => console.error("[loyalty] reverse failed", e));

      await emit({ type: "order.refunded", orderId: order.id, amountCents: charge.amount_refunded });
      break;
    }

    default:
      break;
  }

  return NextResponse.json({ received: true });
}
