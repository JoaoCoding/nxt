"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createServiceClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/auth/rbac";
import { collectionInput } from "@/lib/validation/schemas";

export type FormState = { error: string | null };

export async function createCollectionAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requirePermission("collections:write");
  const parsed = collectionInput.safeParse({
    name: formData.get("name"),
    slug: formData.get("slug"),
    description: formData.get("description") ?? "",
    isVisible: formData.get("isVisible") === "on",
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Formulaire invalide." };

  const db = createServiceClient();
  const { data, error } = await db
    .from("collections")
    .insert({
      name: parsed.data.name,
      slug: parsed.data.slug,
      description: parsed.data.description || null,
      is_visible: parsed.data.isVisible,
    })
    .select("id")
    .single();

  if (error || !data) return { error: "Impossible de créer la collection (slug déjà utilisé ?)." };
  revalidatePath("/admin/collections");
  redirect(`/admin/collections/${data.id}`);
}

export async function updateCollectionAction(collectionId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  await requirePermission("collections:write");
  const parsed = collectionInput.safeParse({
    name: formData.get("name"),
    slug: formData.get("slug"),
    description: formData.get("description") ?? "",
    isVisible: formData.get("isVisible") === "on",
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Formulaire invalide." };

  const db = createServiceClient();
  const { error } = await db
    .from("collections")
    .update({
      name: parsed.data.name,
      slug: parsed.data.slug,
      description: parsed.data.description || null,
      is_visible: parsed.data.isVisible,
    })
    .eq("id", collectionId);

  if (error) return { error: "Impossible de mettre à jour la collection." };
  revalidatePath("/admin/collections");
  revalidatePath(`/admin/collections/${collectionId}`);
  return { error: null };
}

export async function deleteCollectionAction(formData: FormData) {
  await requirePermission("collections:write");
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  const db = createServiceClient();
  await db.from("collections").delete().eq("id", id);
  revalidatePath("/admin/collections");
}

export async function addProductToCollectionAction(formData: FormData) {
  await requirePermission("collections:write");
  const collectionId = String(formData.get("collectionId") ?? "");
  const productSlug = String(formData.get("productSlug") ?? "").trim();
  if (!collectionId || !productSlug) return;

  const db = createServiceClient();
  const { data: product } = await db.from("products").select("id").eq("slug", productSlug).maybeSingle();
  if (!product) return;

  const { count } = await db.from("collection_products").select("product_id", { count: "exact", head: true }).eq("collection_id", collectionId);
  await db.from("collection_products").upsert({ collection_id: collectionId, product_id: product.id, position: count ?? 0 });
  revalidatePath(`/admin/collections/${collectionId}`);
}

export async function removeProductFromCollectionAction(formData: FormData) {
  await requirePermission("collections:write");
  const collectionId = String(formData.get("collectionId") ?? "");
  const productId = String(formData.get("productId") ?? "");
  if (!collectionId || !productId) return;
  const db = createServiceClient();
  await db.from("collection_products").delete().eq("collection_id", collectionId).eq("product_id", productId);
  revalidatePath(`/admin/collections/${collectionId}`);
}
