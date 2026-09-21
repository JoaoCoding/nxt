"use server";

import { revalidatePath } from "next/cache";
import { createServiceClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/auth/rbac";
import { getShippingSettings } from "@/modules/content/settings";
import { emit } from "@/lib/events";

export async function updateShippingSettingsAction(formData: FormData) {
  await requirePermission("shipping:write");

  const toCents = (name: string, fallback: number) => {
    const raw = Number(formData.get(name));
    return Number.isFinite(raw) && raw >= 0 ? Math.round(raw * 100) : fallback;
  };

  const current = await getShippingSettings();
  const value = {
    standardCents: toCents("standard", current.standardCents),
    standardDelay: String(formData.get("standardDelay") ?? current.standardDelay).slice(0, 80),
    expressEnabled: formData.get("expressEnabled") === "on",
    expressCents: toCents("express", current.expressCents),
    expressDelay: String(formData.get("expressDelay") ?? current.expressDelay).slice(0, 80),
    freeThresholdCents: toCents("freeThreshold", current.freeThresholdCents),
    carriers: String(formData.get("carriers") ?? "")
      .split(",")
      .map((c) => c.trim())
      .filter(Boolean)
      .slice(0, 12),
    returnsPolicy: String(formData.get("returnsPolicy") ?? current.returnsPolicy).slice(0, 500),
  };

  const db = createServiceClient();
  await db.from("settings").upsert({ key: "shipping", value });

  revalidatePath("/admin/shipping");
  revalidatePath("/", "layout");
}

/** Marque une commande comme expédiée et enregistre le suivi. */
export async function markOrderShippedAction(formData: FormData) {
  const admin = await requirePermission("orders:update_status");
  const orderId = String(formData.get("orderId") ?? "");
  const carrier = String(formData.get("carrier") ?? "").trim();
  const trackingNumber = String(formData.get("trackingNumber") ?? "").trim();
  const trackingUrl = String(formData.get("trackingUrl") ?? "").trim();
  if (!orderId) return;

  const db = createServiceClient();
  await db
    .from("orders")
    .update({
      status: "shipped",
      fulfillment_status: "fulfilled",
      carrier: carrier || null,
      tracking_number: trackingNumber || null,
      tracking_url: trackingUrl || null,
      shipped_at: new Date().toISOString(),
    })
    .eq("id", orderId);

  await db.from("order_status_history").insert({
    order_id: orderId,
    status: "shipped",
    note: trackingNumber ? `Expédiée — ${carrier} ${trackingNumber}` : "Expédiée",
    created_by: admin.id,
  });

  await emit({ type: "order.shipped", orderId });

  revalidatePath("/admin/shipping");
  revalidatePath(`/admin/orders/${orderId}`);
}
