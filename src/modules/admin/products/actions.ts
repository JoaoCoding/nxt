"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createServiceClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/auth/rbac";
import { z } from "zod";
import { productInput } from "@/lib/validation/schemas";
import { notifyRestockSubscribers } from "@/modules/restock/service";
import type { ProductStatus } from "@/types/database";

export type FormState = { error: string | null };

function slugify(input: string) {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export async function createProductAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requirePermission("products:write");

  const parsed = productInput.safeParse({
    name: formData.get("name"),
    slug: formData.get("slug") || slugify(String(formData.get("name") ?? "")),
    description: formData.get("description") ?? "",
    status: formData.get("status") ?? "draft",
    kind: formData.get("kind") ?? "other",
    categoryId: formData.get("categoryId") || null,
    isFeatured: formData.get("isFeatured") === "on",
    requiresShipping: formData.get("requiresShipping") !== "off",
  });

  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Formulaire invalide." };

  const db = createServiceClient();
  const { data, error } = await db
    .from("products")
    .insert({
      name: parsed.data.name,
      slug: parsed.data.slug,
      description: parsed.data.description || null,
      status: parsed.data.status,
      kind: parsed.data.kind,
      category_id: parsed.data.categoryId,
      is_featured: parsed.data.isFeatured,
      requires_shipping: parsed.data.requiresShipping,
      published_at: parsed.data.status === "active" ? new Date().toISOString() : null,
    })
    .select("id")
    .single();

  if (error || !data) return { error: error?.code === "23505" ? "Ce slug est déjà utilisé." : "Impossible de créer le produit." };

  revalidatePath("/admin/products");
  redirect(`/admin/products/${data.id}`);
}

export async function updateProductAction(productId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  await requirePermission("products:write");

  const parsed = productInput.safeParse({
    name: formData.get("name"),
    slug: formData.get("slug"),
    description: formData.get("description") ?? "",
    status: formData.get("status"),
    kind: formData.get("kind"),
    categoryId: formData.get("categoryId") || null,
    isFeatured: formData.get("isFeatured") === "on",
    requiresShipping: formData.get("requiresShipping") !== "off",
  });

  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Formulaire invalide." };

  const db = createServiceClient();
  const { data: current } = await db.from("products").select("status, published_at").eq("id", productId).maybeSingle();

  const { error } = await db
    .from("products")
    .update({
      name: parsed.data.name,
      slug: parsed.data.slug,
      description: parsed.data.description || null,
      status: parsed.data.status,
      kind: parsed.data.kind,
      category_id: parsed.data.categoryId,
      is_featured: parsed.data.isFeatured,
      requires_shipping: parsed.data.requiresShipping,
      published_at: parsed.data.status === "active" && !current?.published_at ? new Date().toISOString() : current?.published_at,
    })
    .eq("id", productId);

  if (error) return { error: error.code === "23505" ? "Ce slug est déjà utilisé." : "Impossible de mettre à jour le produit." };

  revalidatePath("/admin/products");
  revalidatePath(`/admin/products/${productId}`);
  return { error: null };
}

export async function deleteProductAction(formData: FormData) {
  await requirePermission("products:write");
  const productId = String(formData.get("productId") ?? "");
  if (!productId) return;

  const db = createServiceClient();
  await db.from("products").delete().eq("id", productId);
  revalidatePath("/admin/products");
}

export async function bulkUpdateProductStatusAction(formData: FormData) {
  await requirePermission("products:write");
  const ids = formData.getAll("productIds").map(String);
  const statusRaw = String(formData.get("status") ?? "");
  const validStatuses: ProductStatus[] = ["draft", "active", "archived"];
  if (ids.length === 0 || !validStatuses.includes(statusRaw as ProductStatus)) return;

  const db = createServiceClient();
  await db.from("products").update({ status: statusRaw as ProductStatus }).in("id", ids);
  revalidatePath("/admin/products");
}

/** Options & variantes */

export async function addProductOptionAction(formData: FormData) {
  await requirePermission("products:write");
  const productId = String(formData.get("productId") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const valuesCsv = String(formData.get("values") ?? "");
  const values = valuesCsv.split(",").map((v) => v.trim()).filter(Boolean);
  if (!productId || !name || values.length === 0) return;

  const db = createServiceClient();
  const { count } = await db.from("product_options").select("id", { count: "exact", head: true }).eq("product_id", productId);
  const { data: option } = await db.from("product_options").insert({ product_id: productId, name, position: count ?? 0 }).select("id").single();
  if (!option) return;

  await db.from("product_option_values").insert(values.map((value, i) => ({ option_id: option.id, value, position: i })));
  revalidatePath(`/admin/products/${productId}`);
}

export async function deleteProductOptionAction(formData: FormData) {
  await requirePermission("products:write");
  const optionId = String(formData.get("optionId") ?? "");
  const productId = String(formData.get("productId") ?? "");
  if (!optionId) return;
  const db = createServiceClient();
  await db.from("product_options").delete().eq("id", optionId);
  revalidatePath(`/admin/products/${productId}`);
}

function cartesianProduct<T>(arrays: T[][]): T[][] {
  return arrays.reduce<T[][]>((acc, curr) => acc.flatMap((combo) => curr.map((item) => [...combo, item])), [[]]);
}

export async function generateVariantsAction(formData: FormData) {
  await requirePermission("products:write");
  const productId = String(formData.get("productId") ?? "");
  if (!productId) return;

  const db = createServiceClient();
  const { data: product } = await db.from("products").select("slug").eq("id", productId).maybeSingle();
  const { data: options } = await db.from("product_options").select("id, name, position").eq("product_id", productId).order("position");
  if (!product || !options || options.length === 0) return;

  const { data: values } = await db
    .from("product_option_values")
    .select("id, option_id, value")
    .in("option_id", options.map((o) => o.id));

  const valuesByOption = options.map((o) => (values ?? []).filter((v) => v.option_id === o.id));
  if (valuesByOption.some((v) => v.length === 0)) return;

  const combinations = cartesianProduct(valuesByOption);

  const { data: existingLinks } = await db
    .from("product_variant_options")
    .select("variant_id, option_value_id, product_variants!inner(product_id)")
    .eq("product_variants.product_id", productId);

  const existingCombos = new Map<string, string>();
  for (const combo of combinations) {
    const ids = combo.map((v) => v.id).sort();
    const key = ids.join(",");
    if (!existingCombos.has(key)) existingCombos.set(key, "");
  }

  const variantIdToValueIds = new Map<string, string[]>();
  for (const link of existingLinks ?? []) {
    const list = variantIdToValueIds.get(link.variant_id) ?? [];
    list.push(link.option_value_id);
    variantIdToValueIds.set(link.variant_id, list);
  }
  const existingKeys = new Set([...variantIdToValueIds.values()].map((ids) => [...ids].sort().join(",")));

  const { count: variantCount } = await db.from("product_variants").select("id", { count: "exact", head: true }).eq("product_id", productId);
  let nextIndex = (variantCount ?? 0) + 1;

  for (const combo of combinations) {
    const key = combo
      .map((v) => v.id)
      .sort()
      .join(",");
    if (existingKeys.has(key)) continue;

    const title = combo.map((v) => v.value).join(" / ");
    const sku = `${product.slug.toUpperCase().slice(0, 20)}-${nextIndex++}`;

    const { data: variant } = await db
      .from("product_variants")
      .insert({ product_id: productId, sku, title, price_cents: 0, available_stock: 0, position: nextIndex })
      .select("id")
      .single();

    if (variant) {
      await db.from("product_variant_options").insert(combo.map((v) => ({ variant_id: variant.id, option_value_id: v.id })));
    }
  }

  revalidatePath(`/admin/products/${productId}`);
}

export async function updateVariantAction(formData: FormData) {
  await requirePermission("products:write");
  const variantId = String(formData.get("variantId") ?? "");
  const productId = String(formData.get("productId") ?? "");
  if (!variantId) return;

  const db = createServiceClient();
  const { data: before } = await db.from("product_variants").select("available_stock").eq("id", variantId).maybeSingle();
  const nextStock = Math.max(0, Number(formData.get("availableStock") ?? 0));

  await db
    .from("product_variants")
    .update({
      sku: String(formData.get("sku") ?? ""),
      price_cents: Math.max(0, Math.round(Number(formData.get("price")) * 100)),
      compare_at_price_cents: formData.get("compareAtPrice") ? Math.round(Number(formData.get("compareAtPrice")) * 100) : null,
      available_stock: nextStock,
      allow_preorder: formData.get("allowPreorder") === "on",
      is_active: formData.get("isActive") === "on",
    })
    .eq("id", variantId);

  // Rupture → de nouveau en stock : prévient les inscrits « préviens-moi ».
  if ((before?.available_stock ?? 0) <= 0 && nextStock > 0) {
    await notifyRestockSubscribers(variantId);
  }

  revalidatePath(`/admin/products/${productId}`);
  revalidatePath("/", "layout");
}

const variantRowSchema = z.object({
  id: z.string().uuid(),
  sku: z.string().trim().min(1, "SKU obligatoire").max(80),
  price: z.number().min(0).max(100_000),
  compareAtPrice: z.number().min(0).max(100_000).nullable(),
  availableStock: z.number().int().min(0).max(1_000_000),
  isActive: z.boolean(),
  allowPreorder: z.boolean(),
});

export type VariantRowInput = z.infer<typeof variantRowSchema>;
export type BulkVariantsResult = { error: string | null; updated: number };

/**
 * Enregistre en une fois toutes les variantes modifiées d'un produit (édition
 * en tableau). Chaque ligne est validée côté serveur et doit appartenir au
 * produit : on ne fait jamais confiance aux identifiants envoyés par le client.
 */
export async function updateVariantsAction(productId: string, rows: VariantRowInput[]): Promise<BulkVariantsResult> {
  await requirePermission("products:write");

  const parsed = z.array(variantRowSchema).max(200).safeParse(rows);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Valeurs invalides.", updated: 0 };
  }
  if (parsed.data.length === 0) return { error: null, updated: 0 };

  const db = createServiceClient();
  const { data: existing } = await db
    .from("product_variants")
    .select("id, available_stock")
    .eq("product_id", productId)
    .in("id", parsed.data.map((r) => r.id));
  const known = new Map((existing ?? []).map((v) => [v.id, v.available_stock]));

  let updated = 0;
  for (const row of parsed.data) {
    if (!known.has(row.id)) continue;
    const compare = row.compareAtPrice != null && row.compareAtPrice > 0 ? Math.round(row.compareAtPrice * 100) : null;
    const { error } = await db
      .from("product_variants")
      .update({
        sku: row.sku,
        price_cents: Math.round(row.price * 100),
        compare_at_price_cents: compare,
        available_stock: row.availableStock,
        is_active: row.isActive,
        allow_preorder: row.allowPreorder,
      })
      .eq("id", row.id);
    if (error) {
      revalidatePath(`/admin/products/${productId}`);
      return {
        error: error.code === "23505" ? `Le SKU « ${row.sku} » est déjà utilisé.` : `Échec sur « ${row.sku} » : ${error.message}`,
        updated,
      };
    }
    updated++;

    // Rupture → de nouveau en stock : prévient les inscrits « préviens-moi ».
    if ((known.get(row.id) ?? 0) <= 0 && row.availableStock > 0) {
      await notifyRestockSubscribers(row.id);
    }
  }

  revalidatePath(`/admin/products/${productId}`);
  revalidatePath("/", "layout");
  return { error: null, updated };
}

export async function deleteVariantAction(formData: FormData) {
  await requirePermission("products:write");
  const variantId = String(formData.get("variantId") ?? "");
  const productId = String(formData.get("productId") ?? "");
  if (!variantId) return;
  const db = createServiceClient();
  await db.from("product_variants").delete().eq("id", variantId);
  revalidatePath(`/admin/products/${productId}`);
}

/** Images */

/**
 * Enregistre une image déjà envoyée au bucket par le navigateur
 * (cf. components/admin/image-uploader.tsx) : le fichier ne transite pas par
 * la Server Action, donc aucune limite de taille de corps de requête.
 */
export async function addProductImageAction(formData: FormData) {
  await requirePermission("products:write");
  const productId = String(formData.get("productId") ?? "");
  const imageUrl = String(formData.get("imageUrl") ?? "");
  if (!productId || !imageUrl) return;

  const db = createServiceClient();
  const { count } = await db.from("product_images").select("id", { count: "exact", head: true }).eq("product_id", productId);
  await db.from("product_images").insert({ product_id: productId, url: imageUrl, alt: "", position: count ?? 0 });

  revalidatePath(`/admin/products/${productId}`);
  revalidatePath("/", "layout");
}

export async function deleteProductImageAction(formData: FormData) {
  await requirePermission("products:write");
  const imageId = String(formData.get("imageId") ?? "");
  const productId = String(formData.get("productId") ?? "");
  if (!imageId) return;
  const db = createServiceClient();
  await db.from("product_images").delete().eq("id", imageId);
  revalidatePath(`/admin/products/${productId}`);
}

/**
 * L'ordre des variantes (position) pilote quelle offre apparaît en tête
 * dans les usages qui prennent « la première » (souvent achetés ensemble,
 * flux JSON-LD…) et l'ordre d'affichage dans cet écran.
 */
export async function moveVariantAction(variantId: string, direction: "up" | "down") {
  await requirePermission("products:write");
  const db = createServiceClient();
  const { data: variant } = await db.from("product_variants").select("id, product_id, position").eq("id", variantId).maybeSingle();
  if (!variant) return;

  const { data: siblings } = await db
    .from("product_variants")
    .select("id, position")
    .eq("product_id", variant.product_id)
    .order("position");
  if (!siblings) return;

  const index = siblings.findIndex((s) => s.id === variantId);
  const targetIndex = index + (direction === "up" ? -1 : 1);
  if (index === -1 || targetIndex < 0 || targetIndex >= siblings.length) return;
  const target = siblings[targetIndex];

  await db.from("product_variants").update({ position: target.position }).eq("id", variantId);
  await db.from("product_variants").update({ position: siblings[index].position }).eq("id", target.id);
  revalidatePath(`/admin/products/${variant.product_id}`);
}

/**
 * L'ordre des valeurs d'une option pilote quel choix est présélectionné sur
 * la fiche produit (la première valeur disponible de chaque option) : c'est
 * le vrai levier pour décider « ce qui s'affiche en premier ».
 */
export async function moveOptionValueAction(valueId: string, direction: "up" | "down") {
  await requirePermission("products:write");
  const db = createServiceClient();
  const { data: value } = await db.from("product_option_values").select("id, option_id, position").eq("id", valueId).maybeSingle();
  if (!value) return;

  const { data: siblings } = await db
    .from("product_option_values")
    .select("id, position")
    .eq("option_id", value.option_id)
    .order("position");
  if (!siblings) return;

  const index = siblings.findIndex((s) => s.id === valueId);
  const targetIndex = index + (direction === "up" ? -1 : 1);
  if (index === -1 || targetIndex < 0 || targetIndex >= siblings.length) return;
  const target = siblings[targetIndex];

  await db.from("product_option_values").update({ position: target.position }).eq("id", valueId);
  await db.from("product_option_values").update({ position: siblings[index].position }).eq("id", target.id);

  const { data: option } = await db.from("product_options").select("product_id").eq("id", value.option_id).maybeSingle();
  if (option) revalidatePath(`/admin/products/${option.product_id}`);
}

/**
 * L'ordre des OPTIONS (Taille avant Goût, ou l'inverse) décide leur ordre
 * d'affichage sur la fiche produit — c'est ce qui fait qu'une fiche « ne
 * ressemble pas » à une autre alors que le code est identique.
 */
export async function moveProductOptionAction(optionId: string, direction: "up" | "down") {
  await requirePermission("products:write");
  const db = createServiceClient();
  const { data: option } = await db.from("product_options").select("id, product_id, position").eq("id", optionId).maybeSingle();
  if (!option) return;

  const { data: siblings } = await db
    .from("product_options")
    .select("id, position")
    .eq("product_id", option.product_id)
    .order("position");
  if (!siblings) return;

  const index = siblings.findIndex((s) => s.id === optionId);
  const targetIndex = index + (direction === "up" ? -1 : 1);
  if (index === -1 || targetIndex < 0 || targetIndex >= siblings.length) return;
  const target = siblings[targetIndex];

  await db.from("product_options").update({ position: target.position }).eq("id", optionId);
  await db.from("product_options").update({ position: siblings[index].position }).eq("id", target.id);
  revalidatePath(`/admin/products/${option.product_id}`);
}

/**
 * Associe une image à une variante précise (elle n'apparaît alors que quand
 * cette variante est sélectionnée) ou la rend commune à toutes (variantId
 * vide) — cf. la galerie de la fiche produit, qui filtre sur ce champ.
 */
export async function setProductImageVariantAction(formData: FormData) {
  await requirePermission("products:write");
  const imageId = String(formData.get("imageId") ?? "");
  const productId = String(formData.get("productId") ?? "");
  const variantId = String(formData.get("variantId") ?? "").trim();
  if (!imageId) return;

  const db = createServiceClient();
  await db.from("product_images").update({ variant_id: variantId || null }).eq("id", imageId);
  revalidatePath(`/admin/products/${productId}`);
  revalidatePath("/", "layout");
}

/**
 * Vignette dédiée aux grilles (boutique, accueil, « tu aimeras aussi »…),
 * stockée à part de `product_images` : elle ne peut donc jamais se
 * retrouver dans la galerie de la fiche produit.
 */
export async function setProductCardImageAction(formData: FormData) {
  await requirePermission("products:write");
  const productId = String(formData.get("productId") ?? "");
  const imageUrl = String(formData.get("imageUrl") ?? "");
  if (!productId || !imageUrl) return;

  const db = createServiceClient();
  const { data } = await db.from("settings").select("value").eq("key", "product_card_images").maybeSingle();
  const current = (data?.value as Record<string, string> | null) ?? {};
  await db.from("settings").upsert({ key: "product_card_images", value: { ...current, [productId]: imageUrl } });

  revalidatePath(`/admin/products/${productId}`);
  revalidatePath("/", "layout");
}

export async function removeProductCardImageAction(formData: FormData) {
  await requirePermission("products:write");
  const productId = String(formData.get("productId") ?? "");
  if (!productId) return;

  const db = createServiceClient();
  const { data } = await db.from("settings").select("value").eq("key", "product_card_images").maybeSingle();
  const current = { ...((data?.value as Record<string, string> | null) ?? {}) };
  delete current[productId];
  await db.from("settings").upsert({ key: "product_card_images", value: current });

  revalidatePath(`/admin/products/${productId}`);
  revalidatePath("/", "layout");
}
