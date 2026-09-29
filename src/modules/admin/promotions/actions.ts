"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createServiceClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/auth/rbac";
import { discountInput } from "@/lib/validation/schemas";

export type FormState = { error: string | null };

function parseFormToDiscount(formData: FormData) {
  return discountInput.safeParse({
    code: formData.get("code"),
    type: formData.get("type"),
    percentage: formData.get("percentage") ? Number(formData.get("percentage")) : null,
    amountCents: formData.get("amount") ? Math.round(Number(formData.get("amount")) * 100) : null,
    minSubtotalCents: Math.round(Number(formData.get("minSubtotal") ?? 0) * 100),
    appliesTo: formData.get("appliesTo") ?? "all",
    startsAt: new Date(String(formData.get("startsAt") || new Date().toISOString())).toISOString(),
    endsAt: formData.get("endsAt") ? new Date(String(formData.get("endsAt"))).toISOString() : null,
    usageLimit: formData.get("usageLimit") ? Number(formData.get("usageLimit")) : null,
    usageLimitPerCustomer: formData.get("usageLimitPerCustomer") ? Number(formData.get("usageLimitPerCustomer")) : null,
    isActive: formData.get("isActive") === "on",
    productIds: formData.getAll("productIds").map(String),
    collectionIds: formData.getAll("collectionIds").map(String),
  });
}

export async function createDiscountAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requirePermission("promotions:write");
  const parsed = parseFormToDiscount(formData);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Formulaire invalide." };

  const db = createServiceClient();
  const { data, error } = await db
    .from("discounts")
    .insert({
      code: parsed.data.code.toUpperCase(),
      type: parsed.data.type,
      percentage: parsed.data.percentage,
      amount_cents: parsed.data.amountCents,
      min_subtotal_cents: parsed.data.minSubtotalCents,
      applies_to: parsed.data.appliesTo,
      starts_at: parsed.data.startsAt,
      ends_at: parsed.data.endsAt,
      usage_limit: parsed.data.usageLimit,
      usage_limit_per_customer: parsed.data.usageLimitPerCustomer,
      is_active: parsed.data.isActive,
    })
    .select("id")
    .single();

  if (error || !data) return { error: "Ce code promo existe déjà." };

  if (parsed.data.appliesTo === "products" && parsed.data.productIds?.length) {
    await db.from("discount_products").insert(parsed.data.productIds.map((productId) => ({ discount_id: data.id, product_id: productId })));
  } else if (parsed.data.appliesTo === "collections" && parsed.data.collectionIds?.length) {
    await db
      .from("discount_collections")
      .insert(parsed.data.collectionIds.map((collectionId) => ({ discount_id: data.id, collection_id: collectionId })));
  }

  revalidatePath("/admin/promotions");
  redirect("/admin/promotions");
}

export async function toggleDiscountActiveAction(formData: FormData) {
  await requirePermission("promotions:write");
  const id = String(formData.get("id") ?? "");
  const isActive = formData.get("isActive") === "true";
  if (!id) return;
  const db = createServiceClient();
  await db.from("discounts").update({ is_active: !isActive }).eq("id", id);
  revalidatePath("/admin/promotions");
}

export async function deleteDiscountAction(formData: FormData) {
  await requirePermission("promotions:write");
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  const db = createServiceClient();
  await db.from("discounts").delete().eq("id", id);
  revalidatePath("/admin/promotions");
}
