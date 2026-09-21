import type { Metadata } from "next";
import { notFoundOrRedirect } from "@/lib/seo/redirects";
import { ProductGrid } from "@/components/store/product-grid";
import { BreadcrumbJsonLd } from "@/lib/seo/json-ld";
import { listCategories, listProducts } from "@/modules/catalog/queries";
import { buildMetadata } from "@/lib/seo/metadata";
import { createServiceClient } from "@/lib/supabase/server";

export async function generateStaticParams() {
  const categories = await listCategories();
  return categories.map((c) => ({ category: c.slug }));
}

async function getCategory(slug: string) {
  const db = createServiceClient();
  const { data } = await db.from("categories").select("id, name, slug, kind, description").eq("slug", slug).eq("is_visible", true).maybeSingle();
  return data;
}

export async function generateMetadata({ params }: { params: Promise<{ category: string }> }): Promise<Metadata> {
  const { category: slug } = await params;
  const category = await getCategory(slug);
  if (!category) return {};
  return buildMetadata({
    title: category.name,
    description: category.description || `Découvrez la gamme ${category.name} NXT.`,
    path: `/shop/${slug}`,
  });
}

export default async function CategoryPage({ params }: { params: Promise<{ category: string }> }) {
  const { category: slug } = await params;
  const category = await getCategory(slug);
  if (!category) {
    await notFoundOrRedirect(`/shop/${slug}`);
    return null;
  }

  const { products, total } = await listProducts({ categorySlug: slug, limit: 48 });

  return (
    <div className="nxt-container py-10 md:py-16">
      <BreadcrumbJsonLd
        items={[
          { name: "Accueil", path: "/" },
          { name: "Shop", path: "/shop" },
          { name: category.name, path: `/shop/${slug}` },
        ]}
      />
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted">{total} produits</p>
        <h1 className="font-display text-4xl font-black tracking-tight md:text-5xl">{category.name}</h1>
        {category.description && <p className="mt-2 max-w-lg text-sm text-muted">{category.description}</p>}
      </div>
      <ProductGrid products={products} />
    </div>
  );
}
