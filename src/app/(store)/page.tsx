import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui/button";
import { ProductCard } from "@/components/store/product-card";
import { SectionHeading } from "@/components/store/section-heading";
import { HeroCarousel } from "@/components/store/hero-carousel";
import { NUTRITION_FORCED_OFF } from "@/lib/constants";
import { listProducts, getNextEndingPreorder } from "@/modules/catalog/queries";
import {
  FOCAL_POINT_CLASSES,
  getCountdowns,
  getHeroSlides,
  getHomepageSettings,
  getNutritionEnabled,
  isNutritionHref,
  getUniverseBannerSettings,
  getUniverseTiles,
} from "@/modules/content/settings";
import { stripNutritionFromHeroSlides } from "@/modules/content/nutrition";
import type { HomepageProductSection } from "@/modules/content/settings";
import type { ProductCard as ProductCardType } from "@/modules/catalog/types";
import { buildMetadata } from "@/lib/seo/metadata";
import { cn } from "@/lib/utils";

/** Classes Tailwind écrites en toutes lettres pour que le JIT les génère : une valeur
 * construite dynamiquement (ex. `md:h-[${px}px]`) ne serait pas détectée au build. */
const UNIVERSE_BANNER_HEIGHT_CLASSES: Record<string, string> = {
  compact: "md:h-[440px]",
  normal: "md:h-[560px]",
  large: "md:h-[680px]",
};

export const metadata: Metadata = buildMetadata({
  title: "NXT — More than sport.",
  description: NUTRITION_FORCED_OFF
    ? "NXT lance son premier drop : apparel technique pensé pour ceux qui progressent."
    : "NXT lance son premier drop : apparel technique et nutrition de performance, dans une seule marque pensée pour ceux qui progressent.",
  path: "/",
});

/** Nutrition masquée : un texte éditable qui en parle est retiré plutôt que d'afficher une mention orpheline. */
function withoutNutritionText(text: string): string {
  return /nutrition|compl[ée]ment|whey|cr[ée]atine/i.test(text) ? "" : text;
}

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
  const nutritionEnabled = await getNutritionEnabled();
  const [homepage, nextPreorder, heroSlidesAll, universeTilesAll, universeBanner, countdownEvents, catalogCheck] = await Promise.all([
    getHomepageSettings(),
    getNextEndingPreorder(),
    getHeroSlides(),
    getUniverseTiles(),
    getUniverseBannerSettings(),
    getCountdowns(),
    listProducts({ limit: 1 }),
  ]);

  const universeTiles = nutritionEnabled
    ? universeTilesAll
    : universeTilesAll.filter((t) => t.id !== "nutrition" && !isNutritionHref(t.href));
  const heroSlides = nutritionEnabled
    ? heroSlidesAll
    : await stripNutritionFromHeroSlides(heroSlidesAll);

  const hasProducts = catalogCheck.total > 0;

  const sections = hasProducts
    ? await Promise.all(
        homepage.sections
          .filter((section) => section.enabled && (nutritionEnabled || section.source !== "nutrition"))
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
      {heroSlides.length > 0 && <HeroCarousel slides={heroSlides} countdowns={countdowns} />}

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
                  description={nutritionEnabled ? section.description : withoutNutritionText(section.description)}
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

      {/* LES UNIVERS — mise en forme éditable depuis Admin → Contenus (Select "Mise en forme").
          "diagonal" : cartes empilées sur mobile (comme la grille classique), et à partir de md
          elles sortent du conteneur pour se rejoindre en biais dans une bannière pleine largeur
          (même motif que le hero : cf. hero-carousel.tsx, <section> sans nxt-container).
          "grid" : grille classique contenue, cartes côte à côte dès md, sans biais. */}
      {visibleTiles.length > 0 && universeBanner.style === "grid" && (
        <section className="nxt-container pb-12 md:pb-16">
          <div className={cn("grid gap-4", visibleTiles.length > 1 && "md:grid-cols-2")}>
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
                  className={cn(
                    "object-cover transition-transform duration-500 group-hover:scale-[1.03]",
                    FOCAL_POINT_CLASSES[tile.focalPoint] ?? FOCAL_POINT_CLASSES.center
                  )}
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

      {visibleTiles.length > 0 && universeBanner.style === "diagonal" && (
        <section className="pb-12 md:pb-16">
          <div className="px-4 md:px-0">
            <div
              className={cn(
                "grid gap-4 md:flex md:gap-0 md:overflow-hidden md:bg-ink",
                UNIVERSE_BANNER_HEIGHT_CLASSES[universeBanner.height] ?? UNIVERSE_BANNER_HEIGHT_CLASSES.normal
              )}
            >
              {visibleTiles.map((tile, index) => {
                const split = visibleTiles.length > 1;
                const isSecond = index === 1;
                return (
                  <Link
                    key={tile.id}
                    href={tile.href || "/shop"}
                    className={cn(
                      "group relative flex aspect-[16/9] w-full flex-col justify-end overflow-hidden rounded-xl bg-ink p-7 md:aspect-auto md:h-full md:rounded-none md:p-10",
                      split &&
                        !isSecond &&
                        "md:w-1/2 md:[clip-path:polygon(0_0,100%_0,calc(100%-64px)_100%,0_100%)]",
                      split &&
                        isSecond &&
                        "md:-ml-16 md:w-[calc(50%+64px)] md:[clip-path:polygon(64px_0,100%_0,100%_100%,0_100%)]"
                    )}
                  >
                    <Image
                      src={tile.imageUrl || "/placeholders/tile-clothing.svg"}
                      alt={tile.title}
                      fill
                      sizes={split ? "(max-width: 767px) 100vw, 50vw" : "100vw"}
                      className={cn(
                        "object-cover transition-transform duration-500 group-hover:scale-[1.03]",
                        FOCAL_POINT_CLASSES[tile.focalPoint] ?? FOCAL_POINT_CLASSES.center
                      )}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/15 to-transparent" />
                    <div className="relative z-10 text-paper">
                      <h3 className="nxt-campaign text-2xl md:text-4xl">{tile.title}</h3>
                      {tile.subtitle && <p className="mt-1.5 text-sm text-paper/75">{tile.subtitle}</p>}
                      {tile.ctaLabel && (
                        <span className="mt-4 inline-flex rounded-full bg-paper px-5 py-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-ink transition-transform duration-300 group-hover:scale-105">
                          {tile.ctaLabel}
                        </span>
                      )}
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* CTA MEMBRES — éditable depuis Admin → Contenus → Page d'accueil */}
      {homepage.membersCta.enabled && (
        <section className="border-t border-line bg-bone py-20 md:py-28">
          <div className="nxt-container flex flex-col items-center text-center">
            <h2 className="nxt-campaign max-w-2xl text-4xl md:text-6xl">{homepage.membersCta.title}</h2>
            <p className="mt-4 max-w-md text-sm text-muted md:text-base">{nutritionEnabled ? homepage.membersCta.description : withoutNutritionText(homepage.membersCta.description)}</p>
            <ButtonLink href={homepage.membersCta.buttonHref} variant="primary" size="lg" className="mt-8">
              {homepage.membersCta.buttonLabel}
            </ButtonLink>
          </div>
        </section>
      )}
    </>
  );
}
