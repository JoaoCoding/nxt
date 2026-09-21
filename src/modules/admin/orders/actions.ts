"use server";

import { revalidatePath } from "next/cache";
import { createServiceClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/auth/rbac";
import { stripe } from "@/lib/stripe/client";
import { emit } from "@/lib/events";
import type { Database, OrderStatus } from "@/types/database";

const ORDER_STATUSES: OrderStatus[] = [
  "pending",
  "paid",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
  "refunded",
  "partially_refunded",
];

export async function updateOrderStatusAction(formData: FormData) {
  const admin = await requirePermission("orders:update_status");
  const orderId = String(formData.get("orderId") ?? "");
  const statusRaw = String(formData.get("status") ?? "");
  const trackingNumber = String(formData.get("trackingNumber") ?? "").trim();
  const carrier = String(formData.get("carrier") ?? "").trim();
  const trackingUrl = String(formData.get("trackingUrl") ?? "").trim();
  const note = String(formData.get("note") ?? "").trim();
  if (!orderId || !ORDER_STATUSES.includes(statusRaw as OrderStatus)) return;
  const status = statusRaw as OrderStatus;

  const db = createServiceClient();
  const update: Database["public"]["Tables"]["orders"]["Update"] = { status };
  if (trackingNumber) update.tracking_number = trackingNumber;
  if (carrier) update.carrier = carrier;
  if (trackingUrl) update.tracking_url = trackingUrl;
  if (status === "shipped") update.shipped_at = new Date().toISOString();
  if (status === "delivered") {
    update.delivered_at = new Date().toISOString();
    update.fulfillment_status = "fulfilled";
  }

  await db.from("orders").update(update).eq("id", orderId);
  await db.from("order_status_history").insert({ order_id: orderId, status, note: note || null, created_by: admin.id });

  if (status === "shipped") await emit({ type: "order.shipped", orderId });

  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath("/admin/orders");
}

export async function createRefundAction(formData: FormData) {
  await requirePermission("orders:update_status");
  const orderId = String(formData.get("orderId") ?? "");
  const amount = Number(formData.get("amount") ?? 0);
  const reason = String(formData.get("reason") ?? "");
  if (!orderId || amount <= 0) return;

  const db = createServiceClient();
  const { data: order } = await db.from("orders").select("stripe_payment_intent_id, total_cents").eq("id", orderId).maybeSingle();
  if (!order?.stripe_payment_intent_id) return;

  const amountCents = Math.round(amount * 100);

  const refund = await stripe.refunds.create({
    payment_intent: order.stripe_payment_intent_id,
    amount: amountCents,
    reason: reason ? "requested_by_customer" : undefined,
  });

  await db.from("refunds").insert({
    order_id: orderId,
    stripe_refund_id: refund.id,
    amount_cents: amountCents,
    reason: reason || null,
    status: refund.status ?? "pending",
  });

  const fullyRefunded = amountCents >= order.total_cents;
  await db
    .from("orders")
    .update({ status: fullyRefunded ? "refunded" : "partially_refunded", payment_status: fullyRefunded ? "refunded" : "partially_refunded" })
    .eq("id", orderId);

  await emit({ type: "order.refunded", orderId, amountCents });

  revalidatePath(`/admin/orders/${orderId}`);
}
