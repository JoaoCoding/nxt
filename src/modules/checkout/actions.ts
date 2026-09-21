"use server";

import { redirect } from "next/navigation";
import { createServiceClient } from "@/lib/supabase/server";
import { stripe } from "@/lib/stripe/client";
import { checkoutSchema } from "@/lib/validation/schemas";
import { computeCartTotals } from "@/modules/cart/pricing";
import { getOrCreateCart } from "@/modules/cart/service";
import { SITE_URL } from "@/lib/constants";

export type CheckoutActionState = { error: string | null };

async function releaseLines(lines: { variantId: string; quantity: number }[], upTo: number) {
  const db = createServiceClient();
  for (let i = 0; i < upTo; i++) {
    await db.rpc("release_variant_stock", { p_variant_id: lines[i].variantId, p_qty: lines[i].quantity });
  }
}

export async function createCheckoutSessionAction(
  _prev: CheckoutActionState,
  formData: FormData
): Promise<CheckoutActionState> {
  const raw = {
    email: formData.get("email"),
    shippingMethod: formData.get("shippingMethod") ?? "standard",
    billingSameAsShipping: formData.get("billingSameAsShipping") === "on",
    shippingAddress: {
      fullName: formData.get("fullName"),
      line1: formData.get("line1"),
      line2: formData.get("line2") ?? "",
      city: formData.get("city"),
      postalCode: formData.get("postalCode"),
      countryCode: formData.get("countryCode") ?? "FR",
      phone: formData.get("phone") ?? "",
    },
  };

  const parsed = checkoutSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: "Merci de vérifier les champs du formulaire." };
  }

  const db = createServiceClient();
  const { cartId, customerId } = await getOrCreateCart();
  const discountCode = formData.get("discountCode")?.toString() || undefined;

  const totals = await computeCartTotals(cartId, {
    discountCode,
    shippingMethod: parsed.data.shippingMethod,
    customerId,
  });

  if (totals.lines.length === 0) return { error: "Votre panier est vide." };
  if (totals.discountError) return { error: totals.discountError };

  // Re-vérifie le stock au moment T (le panier peut contenir des quantités
  // devenues indisponibles depuis leur ajout).
  const { data: freshVariants } = await db
    .from("product_variants")
    .select("id, available_stock, is_active")
    .in(
      "id",
      totals.lines.map((l) => l.variantId)
    );

  for (const line of totals.lines) {
    const variant = freshVariants?.find((v) => v.id === line.variantId);
    if (!variant || !variant.is_active || variant.available_stock < line.quantity) {
      return { error: "Un article de votre panier n'est plus disponible en quantité suffisante." };
    }
  }

  // Réservation atomique de stock, ligne par ligne. En cas d'échec partiel,
  // on libère ce qui a déjà été réservé pour ne jamais laisser du stock "fantôme".
  for (let i = 0; i < totals.lines.length; i++) {
    const line = totals.lines[i];
    const { data: reserved } = await db.rpc("reserve_variant_stock", {
      p_variant_id: line.variantId,
      p_qty: line.quantity,
    });
    if (!reserved) {
      await releaseLines(totals.lines, i);
      return { error: "Le stock a changé pendant votre commande. Merci de réessayer." };
    }
  }

  // Snapshot des lignes pour la commande (nom produit, variante, image au moment T).
  const { data: variantDetailsRaw } = await db
    .from("product_variants")
    .select("id, sku, title, products(name, product_images(url, position))")
    .in(
      "id",
      totals.lines.map((l) => l.variantId)
    );

  const variantDetails = variantDetailsRaw as unknown as
    | {
        id: string;
        sku: string;
        title: string | null;
        products:
          | { name: string; product_images: { url: string; position: number }[] }
          | { name: string; product_images: { url: string; position: number }[] }[]
          | null;
      }[]
    | null;

  const shippingAddress = { ...parsed.data.shippingAddress };
  const billingAddress = parsed.data.billingSameAsShipping
    ? shippingAddress
    : parsed.data.billingAddress ?? shippingAddress;

  const { data: order, error: orderError } = await db
    .from("orders")
    .insert({
      email: parsed.data.email,
      customer_id: customerId,
      cart_id: cartId,
      status: "pending",
      payment_status: "pending",
      currency: "EUR",
      subtotal_cents: totals.subtotalCents,
      discount_cents: totals.discountCents,
      shipping_cents: totals.shippingCents,
      tax_cents: totals.taxCents,
      total_cents: totals.totalCents,
      discount_id: totals.discountId,
      discount_code: totals.discountCode,
      shipping_address: shippingAddress,
      billing_address: billingAddress,
      shipping_method: parsed.data.shippingMethod,
    })
    .select("id, order_number")
    .single();

  if (orderError || !order) {
    await releaseLines(totals.lines, totals.lines.length);
    return { error: "Impossible de créer la commande. Merci de réessayer." };
  }

  const orderItemsPayload = totals.lines.map((line) => {
    const detail = variantDetails?.find((v) => v.id === line.variantId);
    const product = Array.isArray(detail?.products) ? detail?.products[0] : detail?.products;
    const images = product?.product_images as { url: string; position: number }[] | undefined;
    const firstImage = images?.sort((a, b) => a.position - b.position)[0]?.url ?? null;
    return {
      order_id: order.id,
      variant_id: line.variantId,
      product_name: product?.name ?? "Produit NXT",
      variant_title: detail?.title ?? null,
      sku: detail?.sku ?? null,
      image_url: firstImage,
      unit_price_cents: line.unitPriceCents,
      quantity: line.quantity,
      total_cents: line.lineTotalCents,
    };
  });

  await db.from("order_items").insert(orderItemsPayload);

  const stripeLineItems = orderItemsPayload.map((item) => ({
    quantity: item.quantity,
    price_data: {
      currency: "eur",
      unit_amount: item.unit_price_cents,
      product_data: {
        name: item.variant_title ? `${item.product_name} — ${item.variant_title}` : item.product_name,
        images: item.image_url ? [item.image_url.startsWith("http") ? item.image_url : `${SITE_URL}${item.image_url}`] : undefined,
      },
    },
  }));

  if (totals.shippingCents > 0) {
    stripeLineItems.push({
      quantity: 1,
      price_data: {
        currency: "eur",
        unit_amount: totals.shippingCents,
        product_data: { name: parsed.data.shippingMethod === "express" ? "Livraison express" : "Livraison standard", images: undefined },
      },
    });
  }

  let discounts: { coupon: string }[] | undefined;
  if (totals.discountCents > 0) {
    const coupon = await stripe.coupons.create({
      amount_off: totals.discountCents,
      currency: "eur",
      duration: "once",
      name: totals.discountCode ?? "NXT",
    });
    discounts = [{ coupon: coupon.id }];
  }

  let checkoutUrl: string | null = null;
  try {
    const session = await stripe.checkout.sessions.create(
      {
        mode: "payment",
        customer_email: parsed.data.email,
        line_items: stripeLineItems,
        discounts,
        success_url: `${SITE_URL}/checkout/success?order=${order.order_number}&session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${SITE_URL}/checkout?cancelled=1`,
        metadata: { order_id: order.id, order_number: order.order_number, cart_id: cartId },
        payment_intent_data: { metadata: { order_id: order.id } },
      },
      { idempotencyKey: `checkout-${order.id}` }
    );

    await db.from("orders").update({ stripe_checkout_session_id: session.id }).eq("id", order.id);
    checkoutUrl = session.url;
  } catch {
    await releaseLines(totals.lines, totals.lines.length);
    await db.from("orders").update({ status: "cancelled", cancelled_at: new Date().toISOString() }).eq("id", order.id);
    return { error: "Le paiement n'a pas pu être initié. Merci de réessayer." };
  }

  if (!checkoutUrl) return { error: "Le paiement n'a pas pu être initié. Merci de réessayer." };
  redirect(checkoutUrl);
}
