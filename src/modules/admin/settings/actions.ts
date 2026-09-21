"use server";

import { revalidatePath } from "next/cache";
import { createServiceClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/auth/rbac";

export async function updateStoreSettingsAction(formData: FormData) {
  await requirePermission("settings:write");

  const value = {
    name: String(formData.get("name") ?? "NXT"),
    tagline: String(formData.get("tagline") ?? ""),
    support_email: String(formData.get("supportEmail") ?? ""),
    default_currency: "EUR",
    social: {
      instagram: String(formData.get("instagram") ?? ""),
      tiktok: String(formData.get("tiktok") ?? ""),
    },
  };

  const db = createServiceClient();
  await db.from("settings").upsert({ key: "store", value });
  revalidatePath("/admin/settings");
}
