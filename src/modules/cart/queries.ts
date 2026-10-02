import "server-only";

import { createServiceClient } from "@/lib/supabase/server";
import { getProductCardImages } from "@/modules/content/settings";
import { findBestUpsell, type Upsell } from "@/lib/variant-savings";

export type CartLineDisplay = {
  itemId: string;
  variantId: string;
  productName: string;
  productSlug: string;
  variantTitle: string | null;
  imageUrl: string | null;
  priceCents: number;
  quantity: number;
  availableStock: number;
  /** Format plus grand et moins cher au gramme/ml, proposé en remplacement d'un clic. */
  upsell: Upsell | null;
};

export async function getCartLines(cartId: string | null): Promise<CartLineDisplay[]> {
  if (!cartId) return [];
  const db = createServiceClient();
  const { data: rawData } = await db
    .from("cart_items")
    .select(
      "id, variant_id, quantity, product_variants(id, title, price_cents, available_stock, products(id, name, slug, product_images(url, position, variant_id)))"
    )
    .eq("cart_id", cartId)
    .order("created_at");

  const data = rawData as unknown as
    | {
        id: string;
        variant_id: string;
        quantity: number;
        product_variants: {
          id: string;
          title: string | null;
          price_cents: number;
          available_stock: number;
          products:
            | { id: string; name: string; slug: string; product_images: { url: string; position: number; variant_id: string | null }[] }
            | { id: string; name: string; slug: string; product_images: { url: string; position: number; variant_id: string | null }[] }[]
            | null;
        } | null;
      }[]
    | null;

  const rows = data ?? [];
  const cardImages = await getProductCardImages();

  // Les autres variantes des mêmes produits, pour repérer un format plus
  // grand et plus avantageux au gramme/ml (cf. lib/variant-savings).
  const productIds = Array.from(
    new Set(
      rows
        .map((item) => {
          const product = Array.isArray(item.product_variants?.products)
            ? item.product_variants?.products[0]
            : item.product_variants?.products;
          return product?.id;
        })
        .filter((id): id is string => Boolean(id))
    )
  );
  const { data: siblingRows } = productIds.length
    ? await db
        .from("product_variants")
        .select("id, product_id, title, price_cents, available_stock, is_active")
        .in("product_id", productIds)
    : { data: [] as { id: string; product_id: string; title: string | null; price_cents: number; available_stock: number; is_active: boolean }[] };
  const siblingsByProduct = new Map<string, typeof siblingRows>();
  for (const v of siblingRows ?? []) {
    const list = siblingsByProduct.get(v.product_id) ?? [];
    list.push(v);
    siblingsByProduct.set(v.product_id, list);
  }

  return rows
    .filter((item) => item.product_variants)
    .map((item) => {
      const variant = item.product_variants!;
      const product = Array.isArray(variant.products) ? variant.products[0] : variant.products;
      // Première image de la variante choisie ; à défaut, couverture de la boutique
      // puis image générique du produit.
      const images = [...(product?.product_images ?? [])].sort((a, b) => a.position - b.position);
      const cover = product ? cardImages[product.id] : undefined;
      const variantImage = images.find((i) => i.variant_id === item.variant_id);
      const image = variantImage ?? (cover ? { url: cover } : (images.find((i) => !i.variant_id) ?? images[0] ?? null));

      const siblings = (product ? siblingsByProduct.get(product.id) : undefined) ?? [];
      const upsell = findBestUpsell(
        { variantId: item.variant_id, title: variant.title, priceCents: variant.price_cents },
        siblings.map((s) => ({
          variantId: s.id,
          title: s.title,
          priceCents: s.price_cents,
          availableStock: s.available_stock,
          isActive: s.is_active,
        }))
      );

      return {
        itemId: item.id,
        variantId: item.variant_id,
        productName: product?.name ?? "Produit NXT",
        productSlug: product?.slug ?? "",
        variantTitle: variant.title,
        imageUrl: image?.url ?? null,
        priceCents: variant.price_cents,
        quantity: item.quantity,
        availableStock: variant.available_stock,
        upsell,
      };
    });
}
