"use server";

import { redirect } from "next/navigation";
import { createServiceClient } from "@/lib/supabase/server";
import { stripe } from "@/lib/stripe/client";
import { checkoutSchema } from "@/lib/validation/schemas";
import { computeCartTotals } from "@/modules/cart/pricing";
import { getOrCreateCart } from "@/modules/cart/service";
import { getProductCardImages } from "@/modules/content/settings";
import { getNewsletterCodeOwner } from "@/modules/newsletter/service";
import { getLoyaltyCodeOwner } from "@/modules/loyalty/service";

export type CheckoutActionState = { error: string | null };

export async function createCheckoutSessionAction(
  _prev: CheckoutActionState,
  formData: FormData
): Promise<CheckoutActionState> {
  // La case HTML `required` ne protège pas contre un appel direct de l'action : on revérifie côté serveur.
  if (formData.get("acceptTerms") !== "on") {
    return { error: "Merci d'accepter les conditions générales de vente pour continuer." };
  }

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

  // Les codes de bienvenue newsletter sont personnels : réservés à l'email
  // auquel ils ont été envoyés, même si le code lui-même circule ailleurs.
  // `usage_limit: 1` (posé à la création du code) les rend déjà à usage
  // unique une fois la commande payée (cf. webhook Stripe).
  if (totals.discountCode) {
    const ownerEmail = (await getNewsletterCodeOwner(totals.discountCode)) ?? (await getLoyaltyCodeOwner(totals.discountCode));
    if (ownerEmail && ownerEmail !== parsed.data.email.trim().toLowerCase()) {
      return { error: "Ce code promo est personnel : il n'est valable qu'avec l'adresse email à laquelle il a été envoyé." };
    }
  }

  // Vérifie le stock au moment T (le panier peut contenir des quantités
  // devenues indisponibles depuis leur ajout). Contrôle simple, non-bloquant
  // pour le stock affiché : le stock n'est décrémenté qu'au paiement confirmé
  // (webhook Stripe), jamais tant que la commande est "pending".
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

  // Snapshot des lignes pour la commande (nom produit, variante, image au moment T).
  const { data: variantDetailsRaw } = await db
    .from("product_variants")
    .select("id, sku, title, products(id, name, product_images(url, position, variant_id))")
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
          | { id: string; name: string; product_images: { url: string; position: number; variant_id: string | null }[] }
          | { id: string; name: string; product_images: { url: string; position: number; variant_id: string | null }[] }[]
          | null;
      }[]
    | null;

  const cardImages = await getProductCardImages();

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
    return { error: "Impossible de créer la commande. Merci de réessayer." };
  }

  const orderItemsPayload = totals.lines.map((line) => {
    const detail = variantDetails?.find((v) => v.id === line.variantId);
    const product = Array.isArray(detail?.products) ? detail?.products[0] : detail?.products;
    const images = [...(product?.product_images ?? [])].sort((a, b) => a.position - b.position);
    // Photo de la variante choisie (parfum/format) ; à défaut, couverture de la
    // boutique puis image générique du produit — jamais la photo d'une autre variante.
    const image =
      images.find((i) => i.variant_id === line.variantId)?.url ??
      (product ? cardImages[product.id] : undefined) ??
      images.find((i) => !i.variant_id)?.url ??
      images[0]?.url ??
      null;
    return {
      order_id: order.id,
      variant_id: line.variantId,
      product_name: product?.name ?? "Produit NXT",
      variant_title: detail?.title ?? null,
      sku: detail?.sku ?? null,
      image_url: image,
      unit_price_cents: line.unitPriceCents,
      quantity: line.quantity,
      total_cents: line.lineTotalCents,
    };
  });

  await db.from("order_items").insert(orderItemsPayload);

  // Paiement embarqué (Stripe Elements), sur sa propre page : un PaymentIntent
  // au montant déjà calculé (remise et livraison incluses), pas de session
  // Stripe hébergée.
  let clientSecret: string | null = null;
  try {
    const paymentIntent = await stripe.paymentIntents.create(
      {
        amount: totals.totalCents,
        currency: "eur",
        receipt_email: parsed.data.email,
        automatic_payment_methods: { enabled: true },
        metadata: { order_id: order.id, order_number: order.order_number, cart_id: cartId ?? "" },
      },
      { idempotencyKey: `checkout-${order.id}` }
    );

    await db.from("orders").update({ stripe_payment_intent_id: paymentIntent.id }).eq("id", order.id);
    clientSecret = paymentIntent.client_secret;
  } catch {
    await db.from("orders").update({ status: "cancelled", cancelled_at: new Date().toISOString() }).eq("id", order.id);
    return { error: "Le paiement n'a pas pu être initié. Merci de réessayer." };
  }

  if (!clientSecret) return { error: "Le paiement n'a pas pu être initié. Merci de réessayer." };
  redirect(`/checkout/payer?order=${order.order_number}&client_secret=${encodeURIComponent(clientSecret)}`);
}
