import type { Metadata } from "next";
import Link from "next/link";
import { Check, ChevronRight, CreditCard, Plus, RotateCcw, ShieldCheck, Truck } from "lucide-react";
import { notFoundOrRedirect } from "@/lib/seo/redirects";
import { AddToCartForm } from "@/components/store/add-to-cart-form";
import { Badge } from "@/components/ui/badge";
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
import { getShippingSettings, getSizeGuides, parseGuideTable } from "@/modules/content/settings";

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
 * deviennent les arguments cochés sous le titre. Une ligne au format
 * « Libellé : valeur » (courte, sans commencer par une puce) devient une
 * ligne de la fiche technique. Le reste forme le texte de l'onglet
 * Description. L'admin garde un seul champ à remplir.
 */
function splitDescription(description: string | null) {
  const benefits: string[] = [];
  const specs: { label: string; value: string }[] = [];
  const body: string[] = [];
  for (const raw of (description ?? "").split("\n")) {
    const line = raw.trim();
    const bullet = line.match(/^[-•✓*]\s*(.+)$/);
    // Une étiquette courte (2-3 mots maximum) suivie de « : » — pas une phrase
    // qui contiendrait un deux-points par hasard.
    const spec = line.match(/^([^:]{1,24}):\s+(.+)$/);
    const specLabel = spec?.[1].trim();
    if (bullet) benefits.push(bullet[1]);
    else if (spec && specLabel && specLabel.split(/\s+/).length <= 3) specs.push({ label: specLabel, value: spec[2].trim() });
    else body.push(raw);
  }
  return { benefits: benefits.slice(0, 4), specs: specs.slice(0, 12), body: body.join("\n").trim() };
}

/** Rend un tableau texte (Admin → Contenus → Guides) : première ligne = en-tête. */
function GuideTable({ rows }: { rows: string[][] }) {
  const [header, ...body] = rows;
  return (
    <table className="w-full border-collapse text-left text-sm">
      <thead>
        <tr>
          {header.map((cell) => (
            <th key={cell} className="border-b border-line pb-2 pr-4 font-semibold">
              {cell}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {body.map((row, i) => (
          <tr key={i}>
            {row.map((cell, j) => (
              <td key={j} className="border-b border-line/60 py-2 pr-4 text-ink/80">
                {cell}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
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

  const [preorder, shipping, crossSell, related, sizeGuides] = await Promise.all([
    getActivePreordersForProduct(product.id),
    getShippingSettings(),
    getCrossSell(product.id, product.kind),
    listProducts({ limit: 9 }),
    getSizeGuides(),
  ]);
  // Même univers d'abord, puis le reste de la boutique.
  const alsoLike = related.products
    .filter((p) => p.id !== product.id)
    .sort((a, b) => Number(b.kind === product.kind) - Number(a.kind === product.kind))
    .slice(0, 8);

  const { benefits, specs, body } = splitDescription(product.description);
  const freeShipping =
    shipping.freeThresholdCents > 0 ? `Livraison offerte dès ${formatMoney(shipping.freeThresholdCents)}` : null;
  const returnsDays = shipping.returnsPolicy.match(/(\d+)\s*jours/)?.[1];
  const universe = product.kind === "nutrition" ? "Nutrition" : "Clothing";
  // Vraie donnée produit, pas une promesse en l'air : y a-t-il au moins une variante en stock ?
  const shipsNow = product.variants.some((v) => v.availableStock > 0);

  const guide = sizeGuides[product.kind === "nutrition" ? "nutrition" : "clothing"];
  const guideRows = parseGuideTable(guide.rows);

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

      {/* Vitrine sombre autour d'une carte blanche : registre ESN. */}
      <section className="bg-ink pb-10 pt-5 text-paper md:pb-16 md:pt-7">
        <div className="nxt-container">
          <nav aria-label="Fil d'Ariane" className="mb-5 flex items-center gap-1 text-xs text-paper/55">
            <Link href="/" className="hover:text-paper">
              Accueil
            </Link>
            <ChevronRight size={12} />
            <Link href="/shop" className="hover:text-paper">
              Shop
            </Link>
            {product.categoryName && product.categorySlug && (
              <>
                <ChevronRight size={12} />
                <Link href={`/shop/${product.categorySlug}`} className="hover:text-paper">
                  {product.categoryName}
                </Link>
              </>
            )}
          </nav>

          <SplitPanes
            left={
              <div className="pb-8 lg:pb-6">
                <ProductGallery images={product.images} name={product.name} />
              </div>
            }
            right={
              <div className="flex flex-col gap-8 pb-8 lg:pb-6 lg:pl-8">
                <div className="rounded-[28px] bg-paper p-6 text-ink shadow-[0_2px_0_0_rgba(255,255,255,0.35),0_35px_80px_-20px_rgba(255,255,255,0.2)] md:p-8">
                  <div className="mx-auto flex max-w-[480px] flex-col gap-7">
                    <header>
                      <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-muted">
                        {universe}
                        {product.categoryName ? ` · ${product.categoryName}` : ""}
                      </p>
                      <h1 className="text-4xl font-extrabold leading-[1.05] tracking-tight md:text-5xl">
                        {product.name}
                      </h1>
                      {product.isFeatured && (
                        <Badge variant="ink" className="mt-3">
                          Meilleure vente
                        </Badge>
                      )}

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

                    {/* Bandeau de confiance : rien que du réel — paiement Stripe, retours et transporteurs d'Admin → Livraison. */}
                    <ul className="flex flex-wrap items-center gap-x-5 gap-y-2 border-y border-line py-3 text-xs font-semibold text-ink/70">
                      <li className="flex items-center gap-1.5">
                        <CreditCard size={15} /> Paiement sécurisé
                      </li>
                      <li className="flex items-center gap-1.5">
                        <Truck size={15} /> {shipping.carriers[0] ?? "Livraison"} suivie
                      </li>
                      <li className="flex items-center gap-1.5">
                        <RotateCcw size={15} /> Retours {returnsDays ? `sous ${returnsDays} jours` : "acceptés"}
                      </li>
                    </ul>

                    {preorder && (
                      <PreorderProgress
                        name={preorder.name}
                        reservedUnits={preorder.reserved_units}
                        goalUnits={preorder.goal_units}
                        endsAt={preorder.ends_at}
                      />
                    )}

                    {/* Réassurance : tout provient d'Admin → Livraison, rien d'inventé. */}
                    <div className="rounded-2xl bg-bone p-5 text-sm">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="flex items-start gap-2.5">
                          <Truck size={18} className="mt-0.5 shrink-0" />
                          <span className="font-semibold">
                            {shipsNow ? "Disponible immédiatement" : "Sur précommande"}
                          </span>
                        </div>
                        <div className="flex items-start gap-2.5">
                          <ShieldCheck size={18} className="mt-0.5 shrink-0" />
                          <span className="font-semibold">Paiement sécurisé</span>
                        </div>
                      </div>
                      <div className="mt-4 flex flex-col gap-1.5 border-t border-line pt-4 text-ink/80">
                        <p>
                          <DeliveryEstimate delay={shipping.standardDelay} />
                          {freeShipping && <span className="block text-xs text-muted">{freeShipping}</span>}
                        </p>
                        <p className="flex items-center gap-2">
                          <RotateCcw size={14} className="shrink-0" />
                          {returnsDays ? `Retours acceptés sous ${returnsDays} jours` : "Retours acceptés"}
                        </p>
                      </div>
                    </div>

                    <div className="border-t border-line">
                      {body && (
                        <Accordion id="description" title="Description" defaultOpen>
                          <p className="whitespace-pre-line">{body}</p>
                        </Accordion>
                      )}
                      {specs.length > 0 && (
                        <Accordion title="Fiche technique">
                          <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5">
                            {specs.map((spec) => (
                              <div key={spec.label} className="contents">
                                <dt className="text-muted">{spec.label}</dt>
                                <dd className="font-medium text-ink">{spec.value}</dd>
                              </div>
                            ))}
                          </dl>
                        </Accordion>
                      )}
                      {guideRows.length > 1 && (
                        <Accordion title={guide.title}>
                          {guide.intro && <p className="mb-3">{guide.intro}</p>}
                          <GuideTable rows={guideRows} />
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

                <CrossSell items={crossSell} />
              </div>
            }
          />
        </div>
      </section>

      {/* Mise en avant des arguments produit, en plus grand — mêmes données que les puces cochées, présentation plus marketing. */}
      {benefits.length > 0 && (
        <section className="border-b border-line bg-bone py-14 md:py-20">
          <div className="nxt-container grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {benefits.map((benefit) => (
              <div key={benefit} className="flex items-start gap-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ink text-paper">
                  <Check size={20} strokeWidth={2.5} />
                </span>
                <p className="pt-1.5 text-lg font-semibold leading-snug">{benefit}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {alsoLike.length > 0 && (
        <section className="nxt-container mt-16">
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
