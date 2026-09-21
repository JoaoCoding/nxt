import "server-only";

import { createServiceClient } from "@/lib/supabase/server";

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
};

export async function getCartLines(cartId: string | null): Promise<CartLineDisplay[]> {
  if (!cartId) return [];
  const db = createServiceClient();
  const { data: rawData } = await db
    .from("cart_items")
    .select(
      "id, variant_id, quantity, product_variants(id, title, price_cents, available_stock, products(name, slug, product_images(url, position)))"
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
            | { name: string; slug: string; product_images: { url: string; position: number }[] }
            | { name: string; slug: string; product_images: { url: string; position: number }[] }[]
            | null;
        } | null;
      }[]
    | null;

  return (data ?? [])
    .filter((item) => item.product_variants)
    .map((item) => {
      const variant = item.product_variants!;
      const product = Array.isArray(variant.products) ? variant.products[0] : variant.products;
      const images = (product?.product_images ?? []) as { url: string; position: number }[];
      const image = [...images].sort((a, b) => a.position - b.position)[0] ?? null;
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
      };
    });
}
