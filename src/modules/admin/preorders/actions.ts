"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createServiceClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/auth/rbac";
import { preorderInput } from "@/lib/validation/schemas";
import type { PreorderStatus } from "@/types/database";

const PREORDER_STATUSES: PreorderStatus[] = ["scheduled", "active", "goal_reached", "production", "fulfilled", "cancelled"];

export type FormState = { error: string | null };

function parseForm(formData: FormData) {
  return preorderInput.safeParse({
    productId: formData.get("productId"),
    variantId: formData.get("variantId") || null,
    name: formData.get("name"),
    goalUnits: Number(formData.get("goalUnits")),
    maxUnits: formData.get("maxUnits") ? Number(formData.get("maxUnits")) : null,
    startsAt: new Date(String(formData.get("startsAt") || new Date().toISOString())).toISOString(),
    endsAt: formData.get("endsAt") ? new Date(String(formData.get("endsAt"))).toISOString() : null,
    status: formData.get("status") ?? "scheduled",
  });
}

export async function createPreorderAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requirePermission("preorders:write");
  const parsed = parseForm(formData);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Formulaire invalide." };

  const db = createServiceClient();
  const { error } = await db.from("preorders").insert({
    product_id: parsed.data.productId,
    variant_id: parsed.data.variantId,
    name: parsed.data.name,
    goal_units: parsed.data.goalUnits,
    max_units: parsed.data.maxUnits,
    starts_at: parsed.data.startsAt,
    ends_at: parsed.data.endsAt,
    status: parsed.data.status,
  });

  if (error) return { error: "Impossible de créer la précommande." };
  revalidatePath("/admin/preorders");
  redirect("/admin/preorders");
}

export async function updatePreorderStatusAction(formData: FormData) {
  await requirePermission("preorders:write");
  const id = String(formData.get("id") ?? "");
  const statusRaw = String(formData.get("status") ?? "");
  if (!id || !PREORDER_STATUSES.includes(statusRaw as PreorderStatus)) return;
  const db = createServiceClient();
  await db.from("preorders").update({ status: statusRaw as PreorderStatus }).eq("id", id);
  revalidatePath("/admin/preorders");
}

export async function deletePreorderAction(formData: FormData) {
  await requirePermission("preorders:write");
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  const db = createServiceClient();
  await db.from("preorders").delete().eq("id", id);
  revalidatePath("/admin/preorders");
}
