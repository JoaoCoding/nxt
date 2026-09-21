"use server";

import { revalidatePath } from "next/cache";
import { createServiceClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/auth/rbac";
import { categoryInput } from "@/lib/validation/schemas";

export async function createCategoryAction(formData: FormData) {
  await requirePermission("categories:write");
  const parsed = categoryInput.safeParse({
    name: formData.get("name"),
    slug: formData.get("slug"),
    kind: formData.get("kind"),
    parentId: formData.get("parentId") || null,
    description: formData.get("description") ?? "",
    isVisible: formData.get("isVisible") === "on",
    position: Number(formData.get("position") ?? 0),
  });
  if (!parsed.success) return;

  const db = createServiceClient();
  await db.from("categories").insert({
    name: parsed.data.name,
    slug: parsed.data.slug,
    kind: parsed.data.kind,
    parent_id: parsed.data.parentId,
    description: parsed.data.description || null,
    is_visible: parsed.data.isVisible,
    position: parsed.data.position,
  });
  revalidatePath("/admin/categories");
}

export async function updateCategoryAction(formData: FormData) {
  await requirePermission("categories:write");
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  const db = createServiceClient();
  await db
    .from("categories")
    .update({
      name: String(formData.get("name") ?? ""),
      is_visible: formData.get("isVisible") === "on",
      position: Number(formData.get("position") ?? 0),
    })
    .eq("id", id);
  revalidatePath("/admin/categories");
}

export async function deleteCategoryAction(formData: FormData) {
  await requirePermission("categories:write");
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  const db = createServiceClient();
  await db.from("categories").delete().eq("id", id);
  revalidatePath("/admin/categories");
}
