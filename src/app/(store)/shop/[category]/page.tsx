import type { Metadata } from "next";
import { notFoundOrRedirect } from "@/lib/seo/redirects";
import { ProductGrid } from "@/components/store/product-grid";
import { BreadcrumbJsonLd } from "@/lib/seo/json-ld";
import { listCategories, listProducts } from "@/modules/catalog/queries";
import { buildMetadata } from "@/lib/seo/metadata";
import { createServiceClient } from "@/lib/supabase/server";
import { getNutritionEnabled } from "@/modules/content/settings";

export async function generateStaticParams() {
  const categories = await listCategories();
  return categories.map((c) => ({ category: c.slug }));
}

async function getCategory(slug: string) {
  const db = createServiceClient();
  const { data } = await db.from("categories").select("id, name, slug, kind, description").eq("slug", slug).eq("is_visible", true).maybeSingle();
  if (data?.kind === "nutrition" && !(await getNutritionEnabled())) return null;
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
    <>
      <BreadcrumbJsonLd
        items={[
          { name: "Accueil", path: "/" },
          { name: "Boutique", path: "/shop" },
          { name: category.name, path: `/shop/${slug}` },
        ]}
      />
      <header className="bg-ink text-paper">
        <div className="nxt-container flex items-end justify-between gap-6 pb-10 pt-14 md:pb-14 md:pt-24">
          <div>
            <p className="nxt-label text-paper/50">Boutique</p>
            <h1 className="nxt-campaign mt-4 text-[clamp(2.75rem,9vw,8rem)]">{category.name}</h1>
            {category.description && <p className="mt-5 max-w-lg text-sm text-paper/60">{category.description}</p>}
          </div>
          <p className="nxt-label hidden pb-2 text-paper/50 sm:block">
            {String(total).padStart(2, "0")} {total > 1 ? "références" : "référence"}
          </p>
        </div>
      </header>
      <div className="nxt-container py-10 md:py-16">
        <ProductGrid products={products} />
      </div>
    </>
  );
}
