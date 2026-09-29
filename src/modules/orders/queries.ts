import "server-only";

import { createServiceClient } from "@/lib/supabase/server";

export async function getOrderForConfirmation(orderNumber: string, paymentIntentId: string) {
  const db = createServiceClient();
  const { data: order } = await db
    .from("orders")
    .select(
      "id, order_number, email, status, payment_status, subtotal_cents, discount_cents, shipping_cents, tax_cents, total_cents, shipping_address, created_at, stripe_payment_intent_id"
    )
    .eq("order_number", orderNumber)
    .eq("stripe_payment_intent_id", paymentIntentId)
    .maybeSingle();

  if (!order) return null;

  const { data: items } = await db
    .from("order_items")
    .select("id, product_name, variant_title, unit_price_cents, quantity, total_cents, image_url")
    .eq("order_id", order.id);

  return { order, items: items ?? [] };
}

export async function getOrdersForCustomer(customerId: string) {
  const db = createServiceClient();
  const { data } = await db
    .from("orders")
    .select("id, order_number, status, payment_status, total_cents, created_at")
    .eq("customer_id", customerId)
    .order("created_at", { ascending: false });
  return data ?? [];
}

export async function getOrderDetailForCustomer(customerId: string, orderNumber: string) {
  const db = createServiceClient();
  const { data: order } = await db
    .from("orders")
    .select(
      "id, order_number, status, payment_status, fulfillment_status, subtotal_cents, discount_cents, shipping_cents, tax_cents, total_cents, shipping_address, tracking_number, tracking_url, carrier, created_at"
    )
    .eq("customer_id", customerId)
    .eq("order_number", orderNumber)
    .maybeSingle();

  if (!order) return null;

  const { data: items } = await db
    .from("order_items")
    .select("id, product_name, variant_title, unit_price_cents, quantity, total_cents, image_url")
    .eq("order_id", order.id);

  return { order, items: items ?? [] };
}
