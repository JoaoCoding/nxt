"use server";

import { revalidatePath } from "next/cache";
import { createServiceClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/auth/rbac";
import { redirectInput, seoMetaInput } from "@/lib/validation/schemas";

export async function upsertSeoMetaAction(formData: FormData) {
  await requirePermission("seo:write");
  const parsed = seoMetaInput.safeParse({
    entityType: formData.get("entityType"),
    entityId: formData.get("entityId") || null,
    path: formData.get("path") || null,
    title: formData.get("title") ?? "",
    description: formData.get("description") ?? "",
    ogImageUrl: formData.get("ogImageUrl") ?? "",
    canonicalPath: formData.get("canonicalPath") ?? "",
    noIndex: formData.get("noIndex") === "on",
  });
  if (!parsed.success) return;

  const db = createServiceClient();
  await db.from("seo_meta").upsert(
    {
      entity_type: parsed.data.entityType,
      entity_id: parsed.data.entityId,
      path: parsed.data.path,
      title: parsed.data.title || null,
      description: parsed.data.description || null,
      og_image_url: parsed.data.ogImageUrl || null,
      canonical_path: parsed.data.canonicalPath || null,
      no_index: parsed.data.noIndex,
    },
    { onConflict: "entity_type,entity_id" }
  );

  revalidatePath("/admin/seo");
}

export async function createRedirectAction(formData: FormData) {
  await requirePermission("seo:write");
  const parsed = redirectInput.safeParse({
    fromPath: formData.get("fromPath"),
    toPath: formData.get("toPath"),
    statusCode: Number(formData.get("statusCode") ?? 301),
  });
  if (!parsed.success) return;

  const db = createServiceClient();
  await db.from("redirects").insert({
    from_path: parsed.data.fromPath,
    to_path: parsed.data.toPath,
    status_code: parsed.data.statusCode,
  });
  revalidatePath("/admin/seo");
}

export async function deleteRedirectAction(formData: FormData) {
  await requirePermission("seo:write");
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  const db = createServiceClient();
  await db.from("redirects").delete().eq("id", id);
  revalidatePath("/admin/seo");
}
