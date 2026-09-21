import "server-only";
import { createServiceClient } from "@/lib/supabase/server";
import type { ProductStatus, CategoryKind } from "@/types/database";

export async function listAdminProducts(opts: { q?: string; status?: ProductStatus; kind?: CategoryKind; limit?: number; offset?: number }) {
  const db = createServiceClient();
  let query = db
    .from("products")
    .select(
      "id, name, slug, status, kind, is_featured, updated_at, product_variants(price_cents, available_stock), product_images(url, position)",
      { count: "exact" }
    )
    .order("updated_at", { ascending: false });

  if (opts.q) query = query.ilike("name", `%${opts.q}%`);
  if (opts.status) query = query.eq("status", opts.status);
  if (opts.kind) query = query.eq("kind", opts.kind);

  const limit = opts.limit ?? 30;
  const offset = opts.offset ?? 0;
  const { data: rawData, count } = await query.range(offset, offset + limit - 1);
  const data = rawData as unknown as
    | {
        id: string;
        name: string;
        slug: string;
        status: ProductStatus;
        kind: CategoryKind;
        is_featured: boolean;
        updated_at: string;
        product_variants: { price_cents: number; available_stock: number }[];
        product_images: { url: string; position: number }[];
      }[]
    | null;

  const products = (data ?? []).map((p) => {
    const variants = p.product_variants ?? [];
    const images = [...(p.product_images ?? [])].sort((a, b) => a.position - b.position);
    return {
      id: p.id,
      name: p.name,
      slug: p.slug,
      status: p.status,
      kind: p.kind,
      isFeatured: p.is_featured,
      updatedAt: p.updated_at,
      priceFromCents: variants.length ? Math.min(...variants.map((v) => v.price_cents)) : 0,
      totalStock: variants.reduce((sum, v) => sum + v.available_stock, 0),
      imageUrl: images[0]?.url ?? null,
    };
  });

  return { products, total: count ?? 0 };
}

export async function getAdminProductById(id: string) {
  const db = createServiceClient();
  const { data: product } = await db
    .from("products")
    .select("id, name, slug, description, status, kind, category_id, brand, is_featured, requires_shipping")
    .eq("id", id)
    .maybeSingle();

  if (!product) return null;

  const [{ data: options }, { data: variants }, { data: variantOptions }, { data: images }, { data: categories }] = await Promise.all([
    db.from("product_options").select("id, name, position").eq("product_id", id).order("position"),
    db
      .from("product_variants")
      .select("id, sku, title, price_cents, compare_at_price_cents, weight_grams, available_stock, reserved_stock, allow_preorder, is_active, position")
      .eq("product_id", id)
      .order("position"),
    db.from("product_variant_options").select("variant_id, option_value_id, product_variants!inner(product_id)").eq("product_variants.product_id", id) as unknown as Promise<{
      data: { variant_id: string; option_value_id: string }[] | null;
    }>,
    db.from("product_images").select("id, url, alt, position, variant_id").eq("product_id", id).order("position"),
    db.from("categories").select("id, name, kind").order("name"),
  ]);

  const optionIds = (options ?? []).map((o) => o.id);
  const { data: optionValues } = optionIds.length
    ? await db.from("product_option_values").select("id, option_id, value, position").in("option_id", optionIds).order("position")
    : { data: [] as { id: string; option_id: string; value: string; position: number }[] };

  return {
    product,
    options: (options ?? []).map((o) => ({
      ...o,
      values: (optionValues ?? []).filter((v) => v.option_id === o.id),
    })),
    variants: (variants ?? []).map((v) => ({
      ...v,
      optionValueIds: (variantOptions ?? []).filter((vo) => vo.variant_id === v.id).map((vo) => vo.option_value_id),
    })),
    images: images ?? [],
    categories: categories ?? [],
  };
}
