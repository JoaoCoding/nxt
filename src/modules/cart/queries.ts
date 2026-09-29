import "server-only";

import { createServiceClient } from "@/lib/supabase/server";
import { getProductCardImages } from "@/modules/content/settings";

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

  const cardImages = await getProductCardImages();

  return (data ?? [])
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
