import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui/button";
import { ProductCard } from "@/components/store/product-card";
import { SectionHeading } from "@/components/store/section-heading";
import { HeroCarousel } from "@/components/store/hero-carousel";
import { listProducts, getNextEndingPreorder } from "@/modules/catalog/queries";
import { getCountdowns, getHeroSlides, getHomepageSettings, getUniverseTiles } from "@/modules/content/settings";
import type { HomepageProductSection } from "@/modules/content/settings";
import type { ProductCard as ProductCardType } from "@/modules/catalog/types";
import { buildMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildMetadata({
  title: "NXT — More than clothes.",
  description:
    "NXT lance son premier drop : apparel technique et nutrition de performance, dans une seule marque pensée pour ceux qui progressent.",
  path: "/",
});

/** Résout la liste de produits d'une section selon sa source (Admin → Contenus → Page d'accueil). */
async function fetchSectionProducts(section: HomepageProductSection): Promise<ProductCardType[]> {
  if (!section.enabled) return [];
  const { limit, sourceSlug } = section;
  switch (section.source) {
    case "clothing":
      return (await listProducts({ kind: "clothing", limit })).products;
    case "nutrition":
      return (await listProducts({ kind: "nutrition", limit })).products;
    case "category":
      return sourceSlug ? (await listProducts({ categorySlug: sourceSlug, limit })).products : [];
    case "collection":
      return sourceSlug ? (await listProducts({ collectionSlug: sourceSlug, limit })).products : [];
    default:
      return (await listProducts({ sort: "newest", limit })).products;
  }
}

export default async function HomePage() {
  const [homepage, nextPreorder, heroSlides, universeTiles, countdownEvents, catalogCheck] = await Promise.all([
    getHomepageSettings(),
    getNextEndingPreorder(),
    getHeroSlides(),
    getUniverseTiles(),
    getCountdowns(),
    listProducts({ limit: 1 }),
  ]);

  const hasProducts = catalogCheck.total > 0;

  const sections = hasProducts
    ? await Promise.all(
        homepage.sections
          .filter((section) => section.enabled)
          .map(async (section) => ({ section, products: await fetchSectionProducts(section) }))
      )
    : [];

  const countdowns: Record<string, { target: string; label: string; expiredText?: string }> = {};
  if (nextPreorder) {
    countdowns.preorder = { target: nextPreorder.endsAt, label: `${nextPreorder.name} — fin dans` };
  }
  for (const event of countdownEvents) {
    if (event.enabled) countdowns[event.id] = { target: event.target, label: event.label, expiredText: event.expiredText };
  }

  const visibleTiles = universeTiles.filter((tile) => tile.enabled);

  return (
    <>
      <HeroCarousel slides={heroSlides} countdowns={countdowns} />

      {/* SECTIONS DE PRODUITS — liste ajoutable/supprimable depuis Admin → Contenus → Page d'accueil. */}
      {!hasProducts ? (
        /* Catalogue encore vide : on l'annonce au lieu de laisser un trou. */
        <section className="nxt-container py-16 md:py-24">
          <div className="border border-dashed border-line px-6 py-16 text-center">
            <p className="nxt-label text-muted">Drop 001</p>
            <h2 className="nxt-display mt-3 text-2xl md:text-3xl">{homepage.emptyState.title}</h2>
            <p className="mx-auto mt-3 max-w-md text-sm text-muted">{homepage.emptyState.description}</p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <ButtonLink href={homepage.emptyState.primaryHref} variant="primary" size="lg">
                {homepage.emptyState.primaryLabel}
              </ButtonLink>
              <ButtonLink href={homepage.emptyState.secondaryHref} variant="outline" size="lg">
                {homepage.emptyState.secondaryLabel}
              </ButtonLink>
            </div>
          </div>
        </section>
      ) : (
        sections.map(({ section, products }, index) =>
          products.length > 0 ? (
            <section
              key={section.id}
              className={index % 2 === 1 ? "border-y border-line bg-bone py-12 md:py-16" : "py-12 md:py-16"}
            >
              <div className="nxt-container">
                <SectionHeading
                  title={section.title}
                  description={section.description}
                  href={section.href || undefined}
                  hrefLabel={section.hrefLabel || "Voir tout"}
                  className="mb-6"
                />
                <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                  {products.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>
              </div>
            </section>
          ) : null
        )
      )}

      {/* LES UNIVERS — cartes éditables depuis Admin → Contenus */}
      {visibleTiles.length > 0 && (
        <section className="nxt-container pb-12 md:pb-16">
          <div className={`grid gap-4 ${visibleTiles.length > 1 ? "md:grid-cols-2" : ""}`}>
            {visibleTiles.map((tile) => (
              <Link
                key={tile.id}
                href={tile.href || "/shop"}
                className="group relative flex aspect-[16/9] flex-col justify-end overflow-hidden rounded-xl bg-ink p-7"
              >
                <Image
                  src={tile.imageUrl || "/placeholders/tile-clothing.svg"}
                  alt={tile.title}
                  fill
                  sizes={visibleTiles.length > 1 ? "(max-width: 768px) 100vw, 50vw" : "100vw"}
                  className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/20 to-transparent" />
                <div className="relative z-10 text-paper">
                  <h3 className="nxt-campaign text-2xl md:text-3xl">{tile.title}</h3>
                  {tile.subtitle && <p className="mt-1.5 text-sm text-paper/75">{tile.subtitle}</p>}
                  {tile.ctaLabel && (
                    <span className="mt-4 inline-flex rounded-full bg-paper px-5 py-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-ink">
                      {tile.ctaLabel}
                    </span>
                  )}
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* CTA MEMBRES — éditable depuis Admin → Contenus → Page d'accueil */}
      {homepage.membersCta.enabled && (
        <section className="border-t border-line bg-bone py-14">
          <div className="nxt-container flex flex-col items-start gap-6 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="nxt-display text-xl md:text-2xl">{homepage.membersCta.title}</h2>
              <p className="mt-1.5 max-w-md text-sm text-muted">{homepage.membersCta.description}</p>
            </div>
            <ButtonLink href={homepage.membersCta.buttonHref} variant="primary" size="lg">
              {homepage.membersCta.buttonLabel}
            </ButtonLink>
          </div>
        </section>
      )}
    </>
  );
}
