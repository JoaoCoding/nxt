import type { Metadata } from "next";
import { notFoundOrRedirect } from "@/lib/seo/redirects";
import { ProductGrid } from "@/components/store/product-grid";
import { BreadcrumbJsonLd } from "@/lib/seo/json-ld";
import { buildMetadata } from "@/lib/seo/metadata";
import { getCollectionBySlug, listProducts } from "@/modules/catalog/queries";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const collection = await getCollectionBySlug(slug);
  if (!collection) return {};
  return buildMetadata({
    title: collection.name,
    description: collection.description || `Découvrez la collection ${collection.name}.`,
    path: `/collections/${slug}`,
    imageUrl: collection.imageUrl,
  });
}

export default async function CollectionPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const collection = await getCollectionBySlug(slug);
  if (!collection) {
    await notFoundOrRedirect(`/collections/${slug}`);
    return null;
  }

  const { products, total } = await listProducts({ collectionSlug: slug, limit: 48 });

  return (
    <div className="nxt-container py-10 md:py-16">
      <BreadcrumbJsonLd
        items={[
          { name: "Accueil", path: "/" },
          { name: "Collections", path: "/collections" },
          { name: collection.name, path: `/collections/${slug}` },
        ]}
      />
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted">{total} produits</p>
        <h1 className="font-display text-4xl font-black tracking-tight md:text-5xl">{collection.name}</h1>
        {collection.description && <p className="mt-2 max-w-lg text-sm text-muted">{collection.description}</p>}
      </div>
      <ProductGrid products={products} />
    </div>
  );
}
