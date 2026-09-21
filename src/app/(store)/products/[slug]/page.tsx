import type { Metadata } from "next";
import { notFoundOrRedirect } from "@/lib/seo/redirects";
import { AddToCartForm } from "@/components/store/add-to-cart-form";
import { ProductGallery } from "@/components/store/product-gallery";
import { PreorderProgress } from "@/components/store/preorder-progress";
import { Badge } from "@/components/ui/badge";
import { BreadcrumbJsonLd, ProductJsonLd } from "@/lib/seo/json-ld";
import { formatMoney } from "@/lib/money";
import { buildMetadata } from "@/lib/seo/metadata";
import { getActivePreordersForProduct, getProductBySlug } from "@/modules/catalog/queries";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return {};

  return buildMetadata({
    title: product.name,
    description: product.description?.slice(0, 300) || `${product.name} — NXT`,
    path: `/products/${slug}`,
    seo: product.seo,
    imageUrl: product.image?.url,
    type: "product",
  });
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) {
    await notFoundOrRedirect(`/products/${slug}`);
    return null;
  }

  const preorder = await getActivePreordersForProduct(product.id);
  const onSale = product.compareAtPriceCents && product.compareAtPriceCents > product.priceFromCents;

  return (
    <div className="nxt-container py-8 md:py-14">
      <BreadcrumbJsonLd
        items={[
          { name: "Accueil", path: "/" },
          { name: "Shop", path: "/shop" },
          ...(product.categoryName && product.categorySlug
            ? [{ name: product.categoryName, path: `/shop/${product.categorySlug}` }]
            : []),
          { name: product.name, path: `/products/${slug}` },
        ]}
      />
      <ProductJsonLd
        name={product.name}
        description={product.description ?? ""}
        images={product.images.map((i) => i.url)}
        sku={product.variants[0]?.sku ?? product.id}
        brand={product.brand}
        path={`/products/${slug}`}
        offers={product.variants.map((v) => ({
          priceCents: v.priceCents,
          currency: v.currency,
          availability: v.availableStock > 0 ? "InStock" : v.allowPreorder ? "PreOrder" : "OutOfStock",
        }))}
      />

      <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
        <ProductGallery images={product.images} name={product.name} />

        <div className="lg:sticky lg:top-24 lg:self-start">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-muted">
            {product.kind === "nutrition" ? "Nutrition" : "Clothing"} {product.categoryName ? `· ${product.categoryName}` : ""}
          </p>
          <h1 className="nxt-display text-3xl normal-case tracking-tight md:text-4xl">{product.name}</h1>

          <div className="mt-3 flex items-center gap-3">
            {product.priceFromCents > 0 ? (
              <>
                <span className="text-xl font-semibold">{formatMoney(product.priceFromCents)}</span>
                {onSale && <span className="text-base text-muted line-through">{formatMoney(product.compareAtPriceCents!)}</span>}
                {onSale && <Badge variant="ink">Promo</Badge>}
              </>
            ) : (
              <span className="text-xl font-semibold text-muted">Indisponible</span>
            )}
          </div>

          {product.description && <p className="mt-5 text-sm leading-relaxed text-ink/80">{product.description}</p>}

          <div className="mt-8">
            <AddToCartForm product={product} />
          </div>

          {preorder && (
            <div className="mt-6">
              <PreorderProgress name={preorder.name} reservedUnits={preorder.reserved_units} goalUnits={preorder.goal_units} endsAt={preorder.ends_at} />
            </div>
          )}

          <dl className="mt-10 grid grid-cols-2 gap-4 border-t border-line pt-6 text-sm">
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted">Marque</dt>
              <dd className="mt-1 font-medium">{product.brand}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted">Livraison</dt>
              <dd className="mt-1 font-medium">Sous 2 à 5 jours ouvrés</dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  );
}
