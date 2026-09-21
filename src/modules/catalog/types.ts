import type { CategoryKind } from "@/types/database";

export type ProductImage = { id: string; url: string; alt: string; variantId: string | null };

export type ProductOptionValue = { id: string; value: string; position: number };
export type ProductOption = { id: string; name: string; position: number; values: ProductOptionValue[] };

export type ProductVariant = {
  id: string;
  sku: string;
  title: string | null;
  priceCents: number;
  compareAtPriceCents: number | null;
  currency: string;
  weightGrams: number | null;
  availableStock: number;
  allowPreorder: boolean;
  isActive: boolean;
  optionValueIds: string[];
};

export type ProductCard = {
  id: string;
  name: string;
  slug: string;
  kind: CategoryKind;
  isFeatured: boolean;
  priceFromCents: number;
  compareAtPriceCents: number | null;
  totalStock: number;
  image: { url: string; alt: string } | null;
  hasPreorder: boolean;
};

export type ProductDetail = ProductCard & {
  description: string | null;
  categoryId: string | null;
  categoryName: string | null;
  categorySlug: string | null;
  brand: string;
  options: ProductOption[];
  variants: ProductVariant[];
  images: ProductImage[];
  seo: {
    title: string | null;
    description: string | null;
    ogImageUrl: string | null;
    canonicalPath: string | null;
    noIndex: boolean;
  } | null;
};

export type CategorySummary = {
  id: string;
  name: string;
  slug: string;
  kind: CategoryKind;
  parentId: string | null;
  imageUrl: string | null;
};

export type CollectionSummary = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  endsAt: string | null;
};
