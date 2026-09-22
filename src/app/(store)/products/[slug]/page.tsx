import type { Metadata } from "next";
import Link from "next/link";
import { Check, ChevronRight, Plus, RotateCcw, ShieldCheck, Truck } from "lucide-react";
import { notFoundOrRedirect } from "@/lib/seo/redirects";
import { AddToCartForm } from "@/components/store/add-to-cart-form";
import { CrossSell } from "@/components/store/cross-sell";
import { DeliveryEstimate } from "@/components/store/delivery-estimate";
import { ProductGallery } from "@/components/store/product-gallery";
import { PreorderProgress } from "@/components/store/preorder-progress";
import { ProductCard } from "@/components/store/product-card";
import { ShareButton } from "@/components/store/share-button";
import { SplitPanes } from "@/components/store/split-panes";
import { BreadcrumbJsonLd, ProductJsonLd } from "@/lib/seo/json-ld";
import { formatMoney } from "@/lib/money";
import { buildMetadata } from "@/lib/seo/metadata";
import { getActivePreordersForProduct, getCrossSell, getProductBySlug, listProducts } from "@/modules/catalog/queries";
import { getShippingSettings } from "@/modules/content/settings";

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

/**
 * Les lignes de la description qui commencent par « - », « • » ou « ✓ »
 * deviennent les arguments cochés sous le titre ; le reste forme le texte
 * de l'onglet Description. L'admin garde un seul champ à remplir.
 */
function splitDescription(description: string | null) {
  const benefits: string[] = [];
  const body: string[] = [];
  for (const line of (description ?? "").split("\n")) {
    const match = line.trim().match(/^[-•✓*]\s*(.+)$/);
    if (match) benefits.push(match[1]);
    else body.push(line);
  }
  return { benefits: benefits.slice(0, 4), body: body.join("\n").trim() };
}

function Accordion({
  id,
  title,
  children,
  defaultOpen,
}: {
  id?: string;
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  return (
    <details id={id} open={defaultOpen} className="group scroll-mt-40 border-b border-line">
      <summary className="nxt-focus flex cursor-pointer list-none items-center justify-between py-4 text-sm font-bold [&::-webkit-details-marker]:hidden">
        {title}
        <Plus size={18} className="transition-transform duration-200 group-open:rotate-45" />
      </summary>
      <div className="pb-5 text-sm leading-relaxed text-ink/80">{children}</div>
    </details>
  );
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) {
    await notFoundOrRedirect(`/products/${slug}`);
    return null;
  }

  const [preorder, shipping, crossSell, related] = await Promise.all([
    getActivePreordersForProduct(product.id),
    getShippingSettings(),
    getCrossSell(product.id, product.kind),
    listProducts({ limit: 9 }),
  ]);
  // Même univers d'abord, puis le reste de la boutique.
  const alsoLike = related.products
    .filter((p) => p.id !== product.id)
    .sort((a, b) => Number(b.kind === product.kind) - Number(a.kind === product.kind))
    .slice(0, 8);

  const { benefits, body } = splitDescription(product.description);
  const freeShipping =
    shipping.freeThresholdCents > 0 ? `Livraison offerte dès ${formatMoney(shipping.freeThresholdCents)}` : null;
  const returnsDays = shipping.returnsPolicy.match(/(\d+)\s*jours/)?.[1];
  const universe = product.kind === "nutrition" ? "Nutrition" : "Clothing";

  return (
    <div className="pb-20">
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

      <SplitPanes
        left={
          <div className="px-4 pt-4 md:px-6 lg:py-6 lg:pl-10 lg:pr-4">
            <ProductGallery images={product.images} name={product.name} />
          </div>
        }
        right={
          <div className="px-4 pt-6 md:px-6 lg:px-12 lg:pb-12 lg:pt-8 xl:px-16">
            <div className="mx-auto flex max-w-[480px] flex-col gap-7">
              <nav aria-label="Fil d'Ariane" className="-mb-3 flex items-center gap-1 text-xs text-muted">
                <Link href="/" className="hover:text-ink">
                  Accueil
                </Link>
                <ChevronRight size={12} />
                <Link href="/shop" className="hover:text-ink">
                  Shop
                </Link>
                {product.categoryName && product.categorySlug && (
                  <>
                    <ChevronRight size={12} />
                    <Link href={`/shop/${product.categorySlug}`} className="hover:text-ink">
                      {product.categoryName}
                    </Link>
                  </>
                )}
              </nav>

              <header>
                <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-muted">
                  {universe}
                  {product.categoryName ? ` · ${product.categoryName}` : ""}
                </p>
                <h1 className="text-3xl font-extrabold leading-tight tracking-tight md:text-4xl">{product.name}</h1>

                {benefits.length > 0 && (
                  <ul className="mt-5 flex flex-col gap-2">
                    {benefits.map((benefit) => (
                      <li key={benefit} className="flex items-start gap-2.5 text-sm">
                        <span className="mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full bg-ink text-paper">
                          <Check size={11} strokeWidth={3} />
                        </span>
                        {benefit}
                      </li>
                    ))}
                  </ul>
                )}

                {benefits.length === 0 && body && (
                  <p className="mt-4 text-sm leading-relaxed text-ink/75">
                    <span className="line-clamp-3">{body}</span>
                    <a
                      href="#description"
                      className="mt-1 inline-block font-semibold text-ink underline underline-offset-4"
                    >
                      Lire la suite
                    </a>
                  </p>
                )}
              </header>

              <AddToCartForm
                product={product}
                shippingNote={freeShipping ?? `Livraison ${formatMoney(shipping.standardCents)}`}
              />

              {preorder && (
                <PreorderProgress
                  name={preorder.name}
                  reservedUnits={preorder.reserved_units}
                  goalUnits={preorder.goal_units}
                  endsAt={preorder.ends_at}
                />
              )}

              {/* Réassurance : tout provient d'Admin → Livraison, rien d'inventé. */}
              <ul className="flex flex-col gap-3 rounded-2xl bg-bone p-5 text-sm">
                <li className="flex items-start gap-3">
                  <Truck size={18} className="mt-0.5 shrink-0" />
                  <span>
                    <DeliveryEstimate delay={shipping.standardDelay} />
                    {freeShipping && <span className="block text-xs text-muted">{freeShipping}</span>}
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <RotateCcw size={18} className="mt-0.5 shrink-0" />
                  <span>{returnsDays ? `Retours acceptés sous ${returnsDays} jours` : "Retours acceptés"}</span>
                </li>
                <li className="flex items-start gap-3">
                  <ShieldCheck size={18} className="mt-0.5 shrink-0" />
                  <span>Paiement 100 % sécurisé</span>
                </li>
              </ul>

              <CrossSell items={crossSell} />

              <div className="border-t border-line">
                {body && (
                  <Accordion id="description" title="Description" defaultOpen>
                    <p className="whitespace-pre-line">{body}</p>
                  </Accordion>
                )}
                <Accordion title="Livraison & retours">
                  <ul className="flex flex-col gap-1.5">
                    <li>
                      Standard — {shipping.standardDelay} · {formatMoney(shipping.standardCents)}
                    </li>
                    {shipping.expressEnabled && (
                      <li>
                        Express — {shipping.expressDelay} · {formatMoney(shipping.expressCents)}
                      </li>
                    )}
                    {freeShipping && <li>{freeShipping} (livraison standard)</li>}
                    {shipping.carriers.length > 0 && <li>Transporteurs : {shipping.carriers.join(", ")}</li>}
                  </ul>
                  <p className="mt-3">{shipping.returnsPolicy}</p>
                </Accordion>
                <ShareButton title={product.name} />
              </div>
            </div>
          </div>
        }
      />

      {alsoLike.length > 0 && (
        <section className="nxt-container mt-20">
          <h2 className="mb-6 text-2xl font-extrabold tracking-tight">Tu aimeras aussi</h2>
          <div className="-mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2 [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-4 md:overflow-visible md:px-0 [&::-webkit-scrollbar]:hidden">
            {alsoLike.map((p) => (
              <div key={p.id} className="w-[46%] shrink-0 snap-start md:w-auto">
                <ProductCard product={p} />
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
