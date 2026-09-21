"use server";

import { revalidatePath } from "next/cache";
import { createServiceClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/auth/rbac";
import { inventoryAdjustSchema } from "@/lib/validation/schemas";

export async function adjustInventoryAction(formData: FormData) {
  const admin = await requirePermission("inventory:write");
  const parsed = inventoryAdjustSchema.safeParse({
    variantId: formData.get("variantId"),
    delta: Number(formData.get("delta")),
    reason: formData.get("reason"),
    note: formData.get("note") ?? "",
  });
  if (!parsed.success) return;

  const db = createServiceClient();
  await db.rpc("adjust_variant_stock", {
    p_variant_id: parsed.data.variantId,
    p_delta: parsed.data.delta,
    p_reason: parsed.data.reason,
    p_note: parsed.data.note || null,
    p_created_by: admin.id,
  });

  revalidatePath("/admin/inventory");
}
