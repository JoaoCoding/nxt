import "server-only";

import { createServiceClient } from "@/lib/supabase/server";
import { getNutritionEnabled, getProductCardImages } from "@/modules/content/settings";
import type { CategoryKind } from "@/types/database";
import type {
  CategorySummary,
  CollectionSummary,
  ProductCard,
  ProductDetail,
  ProductOption,
  ProductVariant,
} from "./types";

function toProductCard(
  row: {
    id: string;
    name: string;
    slug: string;
    kind: CategoryKind;
    is_featured: boolean;
    product_variants: { price_cents: number; compare_at_price_cents: number | null; available_stock: number; allow_preorder: boolean }[];
    product_images: { url: string; alt: string; position: number }[];
  },
  cardImages: Record<string, string> = {}
): ProductCard {
  const activeVariants = row.product_variants ?? [];
  const priceFromCents = activeVariants.length
    ? Math.min(...activeVariants.map((v) => v.price_cents))
    : 0;
  const cheapestCompareAt =
    activeVariants.find((v) => v.price_cents === priceFromCents)?.compare_at_price_cents ?? null;
  const totalStock = activeVariants.reduce((sum, v) => sum + v.available_stock, 0);
  const hasPreorder = activeVariants.some((v) => v.allow_preorder);
  const images = [...(row.product_images ?? [])].sort((a, b) => a.position - b.position);

  // Image propre aux grilles (Admin → Produits → Vignette boutique), sinon
  // la première photo de la fiche produit.
  const cardImageUrl = cardImages[row.id];
  const image = cardImageUrl ? { url: cardImageUrl, alt: row.name } : images[0] ? { url: images[0].url, alt: images[0].alt } : null;

  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    kind: row.kind,
    isFeatured: row.is_featured,
    priceFromCents,
    compareAtPriceCents: cheapestCompareAt,
    totalStock,
    image,
    hasPreorder,
  };
}

const PRODUCT_CARD_SELECT =
  "id, name, slug, kind, is_featured, product_variants(price_cents, compare_at_price_cents, available_stock, allow_preorder, is_active), product_images(url, alt, position)";

const normalizeSearch = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/**
 * Recherche tolérante : sans accents, insensible à la casse, mots partiels
 * ("prot" trouve "Whey Protéine"), tous les mots saisis doivent apparaître dans
 * le nom, la catégorie, l'univers ou la description. Le catalogue est petit, on
 * filtre donc en mémoire plutôt que de dépendre du full-text Postgres, qui ne
 * gère pas les préfixes.
 */
async function searchProductIds(
  db: ReturnType<typeof createServiceClient>,
  q: string,
  nutritionEnabled: boolean
): Promise<string[]> {
  const tokens = normalizeSearch(q).split(/\s+/).filter(Boolean).slice(0, 6);
  if (tokens.length === 0) return [];

  const { data } = await db
    .from("products")
    .select("id, name, kind, description, categories(name)")
    .eq("status", "active")
    .limit(1000);

  const rows = (data ?? []) as unknown as {
    id: string;
    name: string;
    kind: CategoryKind;
    description: string | null;
    categories: { name: string } | { name: string }[] | null;
  }[];

  return rows
    .filter((row) => nutritionEnabled || row.kind !== "nutrition")
    .filter((row) => {
      const category = Array.isArray(row.categories) ? row.categories[0] : row.categories;
      const kindLabel = row.kind === "nutrition" ? "nutrition complement" : "vetement clothing";
      const haystack = normalizeSearch(`${row.name} ${category?.name ?? ""} ${kindLabel} ${row.description ?? ""}`);
      return tokens.every((t) => haystack.includes(t));
    })
    .map((row) => row.id);
}

export async function listProducts(opts: {
  kind?: CategoryKind;
  categorySlug?: string;
  collectionSlug?: string;
  featuredOnly?: boolean;
  search?: string;
  limit?: number;
  offset?: number;
  sort?: "newest" | "price_asc" | "price_desc";
} = {}): Promise<{ products: ProductCard[]; total: number }> {
  const db = createServiceClient();
  const nutritionEnabled = await getNutritionEnabled();
  if (!nutritionEnabled && opts.kind === "nutrition") return { products: [], total: 0 };
  const limit = opts.limit ?? 24;
  const offset = opts.offset ?? 0;

  // Une catégorie parente (Nutrition, Clothing) regroupe aussi les produits de ses sous-catégories.
  let categoryIds: string[] | null = null;
  if (opts.categorySlug) {
    const { data } = await db.from("categories").select("id").eq("slug", opts.categorySlug).maybeSingle();
    if (!data) return { products: [], total: 0 };
    const { data: children } = await db.from("categories").select("id").eq("parent_id", data.id);
    categoryIds = [data.id, ...(children ?? []).map((c) => c.id)];
  }

  let productIdsInCollection: string[] | null = null;
  if (opts.collectionSlug) {
    const { data: collection } = await db
      .from("collections")
      .select("id")
      .eq("slug", opts.collectionSlug)
      .maybeSingle();
    if (!collection) return { products: [], total: 0 };
    const { data: links } = await db
      .from("collection_products")
      .select("product_id")
      .eq("collection_id", collection.id);
    productIdsInCollection = (links ?? []).map((l) => l.product_id);
    if (productIdsInCollection.length === 0) return { products: [], total: 0 };
  }

  let query = db.from("products").select(PRODUCT_CARD_SELECT, { count: "exact" }).eq("status", "active");

  if (opts.kind) query = query.eq("kind", opts.kind);
  else if (!nutritionEnabled) query = query.neq("kind", "nutrition");
  if (categoryIds) query = query.in("category_id", categoryIds);
  if (productIdsInCollection) query = query.in("id", productIdsInCollection);
  if (opts.featuredOnly) query = query.eq("is_featured", true);
  if (opts.search) {
    const ids = await searchProductIds(db, opts.search, nutritionEnabled);
    if (ids.length === 0) return { products: [], total: 0 };
    query = query.in("id", ids);
  }

  if (opts.sort === "newest" || !opts.sort) query = query.order("published_at", { ascending: false });

  const [{ data, count }, cardImages] = await Promise.all([query.range(offset, offset + limit - 1), getProductCardImages()]);

  // Le parser de types de postgrest-js ne peut valider les relations imbriquées
  // qu'à partir des métadonnées générées par `supabase gen types` (absentes ici,
  // cf. src/types/database.ts). On force donc la forme connue du SELECT ci-dessus.
  const rows = (data ?? []) as unknown as Parameters<typeof toProductCard>[0][];
  let products = rows.map((row) => toProductCard(row, cardImages));

  if (opts.sort === "price_asc") products = products.sort((a, b) => a.priceFromCents - b.priceFromCents);
  if (opts.sort === "price_desc") products = products.sort((a, b) => b.priceFromCents - a.priceFromCents);

  return { products, total: count ?? products.length };
}

export async function getProductBySlug(slug: string): Promise<ProductDetail | null> {
  const db = createServiceClient();

  const { data: productRaw } = await db
    .from("products")
    .select(
      "id, name, slug, description, kind, is_featured, category_id, brand, categories(name, slug)"
    )
    .eq("slug", slug)
    .eq("status", "active")
    .maybeSingle();

  // cf. note sur les relations imbriquées plus haut dans ce fichier.
  const product = productRaw as unknown as {
    id: string;
    name: string;
    slug: string;
    description: string | null;
    kind: CategoryKind;
    is_featured: boolean;
    category_id: string | null;
    brand: string;
    categories: { name: string; slug: string } | { name: string; slug: string }[] | null;
  } | null;

  if (!product) return null;
  if (product.kind === "nutrition" && !(await getNutritionEnabled())) return null;

  const [{ data: options }, { data: variants }, { data: variantOptions }, { data: images }, { data: seo }] =
    await Promise.all([
      db.from("product_options").select("id, name, position").eq("product_id", product.id).order("position"),
      db
        .from("product_variants")
        .select(
          "id, sku, title, price_cents, compare_at_price_cents, currency, weight_grams, available_stock, allow_preorder, is_active, position"
        )
        .eq("product_id", product.id)
        .eq("is_active", true)
        .order("position"),
      db
        .from("product_variant_options")
        .select("variant_id, option_value_id, product_variants!inner(product_id)")
        .eq("product_variants.product_id", product.id) as unknown as Promise<{
        data: { variant_id: string; option_value_id: string }[] | null;
      }>,
      db
        .from("product_images")
        .select("id, url, alt, position, variant_id")
        .eq("product_id", product.id)
        .order("position"),
      db.from("seo_meta").select("title, description, og_image_url, canonical_path, no_index").eq("entity_type", "product").eq("entity_id", product.id).maybeSingle(),
    ]);

  const optionIds = (options ?? []).map((o) => o.id);
  const { data: optionValues } = optionIds.length
    ? await db.from("product_option_values").select("id, option_id, value, position").in("option_id", optionIds).order("position")
    : { data: [] as { id: string; option_id: string; value: string; position: number }[] };

  const productOptions: ProductOption[] = (options ?? []).map((opt) => ({
    id: opt.id,
    name: opt.name,
    position: opt.position,
    values: (optionValues ?? [])
      .filter((v) => v.option_id === opt.id)
      .map((v) => ({ id: v.id, value: v.value, position: v.position })),
  }));

  const variantList: ProductVariant[] = (variants ?? []).map((v) => ({
    id: v.id,
    sku: v.sku,
    title: v.title,
    priceCents: v.price_cents,
    compareAtPriceCents: v.compare_at_price_cents,
    currency: v.currency,
    weightGrams: v.weight_grams,
    availableStock: v.available_stock,
    allowPreorder: v.allow_preorder,
    isActive: v.is_active,
    optionValueIds: (variantOptions ?? [])
      .filter((vo) => vo.variant_id === v.id)
      .map((vo) => vo.option_value_id),
  }));

  const sortedImages = [...(images ?? [])].sort((a, b) => a.position - b.position);
  const priceFromCents = variantList.length ? Math.min(...variantList.map((v) => v.priceCents)) : 0;
  const cheapest = variantList.find((v) => v.priceCents === priceFromCents);
  const totalStock = variantList.reduce((sum, v) => sum + v.availableStock, 0);

  const category = Array.isArray(product.categories) ? product.categories[0] : product.categories;

  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    description: product.description,
    kind: product.kind,
    isFeatured: product.is_featured,
    categoryId: product.category_id,
    categoryName: category?.name ?? null,
    categorySlug: category?.slug ?? null,
    brand: product.brand,
    priceFromCents,
    compareAtPriceCents: cheapest?.compareAtPriceCents ?? null,
    totalStock,
    hasPreorder: variantList.some((v) => v.allowPreorder),
    image: sortedImages[0] ? { url: sortedImages[0].url, alt: sortedImages[0].alt } : null,
    options: productOptions,
    variants: variantList,
    images: sortedImages.map((img) => ({ id: img.id, url: img.url, alt: img.alt, variantId: img.variant_id })),
    seo: seo
      ? {
          title: seo.title,
          description: seo.description,
          ogImageUrl: seo.og_image_url,
          canonicalPath: seo.canonical_path,
          noIndex: seo.no_index,
        }
      : null,
  };
}

export async function listCategories(kind?: CategoryKind): Promise<CategorySummary[]> {
  const db = createServiceClient();
  let query = db
    .from("categories")
    .select("id, name, slug, kind, parent_id, image_url")
    .eq("is_visible", true)
    .order("position");
  if (kind) query = query.eq("kind", kind);
  if (!(await getNutritionEnabled())) {
    if (kind === "nutrition") return [];
    query = query.neq("kind", "nutrition");
  }
  const { data } = await query;
  return (data ?? []).map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    kind: c.kind,
    parentId: c.parent_id,
    imageUrl: c.image_url,
  }));
}

export async function listCollections(): Promise<CollectionSummary[]> {
  const db = createServiceClient();
  const { data } = await db
    .from("collections")
    .select("id, name, slug, description, image_url, ends_at")
    .eq("is_visible", true)
    .order("position");
  return (data ?? []).map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    description: c.description,
    imageUrl: c.image_url,
    endsAt: c.ends_at,
  }));
}

export async function getCollectionBySlug(slug: string): Promise<CollectionSummary | null> {
  const db = createServiceClient();
  const { data } = await db
    .from("collections")
    .select("id, name, slug, description, image_url, ends_at")
    .eq("slug", slug)
    .eq("is_visible", true)
    .maybeSingle();
  if (!data) return null;
  return {
    id: data.id,
    name: data.name,
    slug: data.slug,
    description: data.description,
    imageUrl: data.image_url,
    endsAt: data.ends_at,
  };
}

export async function getNextEndingPreorder() {
  const db = createServiceClient();
  const { data } = await db
    .from("preorders")
    .select("id, name, goal_units, reserved_units, ends_at, products(slug)")
    .in("status", ["scheduled", "active", "goal_reached"])
    .not("ends_at", "is", null)
    .order("ends_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (!data) return null;
  const product = Array.isArray(data.products) ? data.products[0] : data.products;
  return {
    id: data.id,
    name: data.name,
    goalUnits: data.goal_units,
    reservedUnits: data.reserved_units,
    endsAt: data.ends_at as string,
    productSlug: product?.slug ?? null,
  };
}

export async function getActivePreordersForProduct(productId: string) {
  const db = createServiceClient();
  const { data } = await db
    .from("preorders")
    .select("id, name, goal_units, max_units, reserved_units, status, ends_at")
    .eq("product_id", productId)
    .in("status", ["scheduled", "active", "goal_reached", "production"])
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return data;
}

export type CrossSellItem = {
  productId: string;
  name: string;
  slug: string;
  kind: CategoryKind;
  imageUrl: string | null;
  priceCents: number;
  variantId: string;
  variantTitle: string | null;
};

/**
 * « Souvent achetés ensemble » : on met en avant l'autre univers en priorité
 * (un vêtement propose de la nutrition et inversement), puis le reste.
 * Seules les variantes réellement vendables sont retenues (actives, en stock,
 * avec un prix), pour que l'ajout en un clic ne puisse pas échouer.
 */
export async function getCrossSell(productId: string, kind: CategoryKind, limit = 3): Promise<CrossSellItem[]> {
  const db = createServiceClient();
  const { data } = await db
    .from("products")
    .select(
      "id, name, slug, kind, product_variants(id, title, price_cents, available_stock, is_active, position), product_images(url, position, variant_id)"
    )
    .eq("status", "active")
    .neq("id", productId)
    .limit(12);

  const rows = (data ?? []) as unknown as {
    id: string;
    name: string;
    slug: string;
    kind: CategoryKind;
    product_variants: { id: string; title: string | null; price_cents: number; available_stock: number; is_active: boolean; position: number }[];
    product_images: { url: string; position: number; variant_id: string | null }[];
  }[];

  const cardImages = await getProductCardImages();
  const nutritionEnabled = await getNutritionEnabled();

  const items: CrossSellItem[] = [];
  for (const row of rows) {
    if (!nutritionEnabled && row.kind === "nutrition") continue;
    const variant = (row.product_variants ?? [])
      .filter((v) => v.is_active && v.available_stock > 0 && v.price_cents > 0)
      .sort((a, b) => a.position - b.position)[0];
    if (!variant) continue;
    const images = [...(row.product_images ?? [])].sort((a, b) => a.position - b.position);
    // Première image de la variante retenue ; à défaut, couverture de la boutique
    // puis image générique du produit (jamais la photo d'une autre variante).
    const imageUrl =
      images.find((i) => i.variant_id === variant.id)?.url ??
      cardImages[row.id] ??
      images.find((i) => !i.variant_id)?.url ??
      images[0]?.url ??
      null;
    items.push({
      productId: row.id,
      name: row.name,
      slug: row.slug,
      kind: row.kind,
      imageUrl,
      priceCents: variant.price_cents,
      variantId: variant.id,
      variantTitle: variant.title,
    });
  }

  return items.sort((a, b) => Number(a.kind === kind) - Number(b.kind === kind)).slice(0, limit);
}
