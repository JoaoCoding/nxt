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

/** Interrupteur « Nutrition » : masque l'univers nutrition sur toute la vitrine (les données restent intactes). */
export async function setNutritionEnabledAction(formData: FormData) {
  await requirePermission("settings:write");

  const enabled = formData.get("enabled") === "true";
  const db = createServiceClient();
  const { data: row } = await db.from("settings").select("value").eq("key", "features").maybeSingle();
  const current = (row?.value ?? {}) as Record<string, unknown>;
  await db.from("settings").upsert({ key: "features", value: { ...current, nutrition_enabled: enabled } });

  // Le menu, le pied de page et les grilles sont dans le layout de la vitrine.
  revalidatePath("/", "layout");
}
