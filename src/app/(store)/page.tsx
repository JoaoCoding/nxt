import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui/button";
import { ProductCard } from "@/components/store/product-card";
import { SectionHeading } from "@/components/store/section-heading";
import { GoalsSection } from "@/components/store/goals-section";
import { HeroCarousel } from "@/components/store/hero-carousel";
import { listProducts, listCollections, getNextEndingPreorder } from "@/modules/catalog/queries";
import { getCountdowns, getHeroSlides, getUniverseTiles } from "@/modules/content/settings";
import { buildMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildMetadata({
  title: "NXT — More than clothes.",
  description:
    "NXT lance son premier drop : apparel technique et nutrition de performance, dans une seule marque pensée pour ceux qui progressent.",
  path: "/",
});

export default async function HomePage() {
  const [{ products: drop }, { products: clothing }, { products: nutrition }, collections, nextPreorder, heroSlides] =
    await Promise.all([
      listProducts({ sort: "newest", limit: 8 }),
      listProducts({ kind: "clothing", limit: 4 }),
      listProducts({ kind: "nutrition", limit: 4 }),
      listCollections(),
      getNextEndingPreorder(),
      getHeroSlides(),
    ]);
  const [countdownEvents, universeTiles] = await Promise.all([getCountdowns(), getUniverseTiles()]);

  const countdowns: Record<string, { target: string; label: string; expiredText?: string }> = {};
  if (nextPreorder) {
    countdowns.preorder = { target: nextPreorder.endsAt, label: `${nextPreorder.name} — fin dans` };
  }
  for (const event of countdownEvents) {
    if (event.enabled) countdowns[event.id] = { target: event.target, label: event.label, expiredText: event.expiredText };
  }

  const hasProducts = drop.length > 0;
  const visibleTiles = universeTiles.filter((tile) => tile.enabled);

  return (
    <>
      <HeroCarousel slides={heroSlides} countdowns={countdowns} />

      {/* LE DROP — tout le catalogue de lancement, Clothing et Nutrition mêlés.
          Au premier drop il n'y a ni best-seller ni « nouveauté » : tout est neuf. */}
      {hasProducts ? (
        <section className="nxt-container py-12 md:py-16">
          <SectionHeading
            title="Le premier drop"
            description="Clothing et Nutrition, lancés ensemble"
            href="/shop"
            hrefLabel="Tout voir"
            className="mb-6"
          />
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {drop.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      ) : (
        /* Catalogue encore vide : on l'annonce au lieu de laisser un trou. */
        <section className="nxt-container py-16 md:py-24">
          <div className="border border-dashed border-line px-6 py-16 text-center">
            <p className="nxt-label text-muted">Drop 001</p>
            <h2 className="nxt-display mt-3 text-2xl md:text-3xl">Le premier drop arrive</h2>
            <p className="mx-auto mt-3 max-w-md text-sm text-muted">
              Clothing et Nutrition sortent ensemble. Créez un compte pour être prévenu en premier et accéder à la
              précommande.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <ButtonLink href="/register" variant="primary" size="lg">
                Être prévenu
              </ButtonLink>
              <ButtonLink href="/about" variant="outline" size="lg">
                Découvrir NXT
              </ButtonLink>
            </div>
          </div>
        </section>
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

      {/* CLOTHING DU DROP */}
      {clothing.length > 0 && (
        <section className="border-y border-line bg-bone py-12 md:py-16">
          <div className="nxt-container">
            <SectionHeading
              title="Clothing"
              description="Les pièces du drop"
              href="/shop/clothing"
              className="mb-6"
            />
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              {clothing.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* NUTRITION DU DROP */}
      {nutrition.length > 0 && (
        <section className="nxt-container py-12 md:py-16">
          <SectionHeading
            title="Nutrition"
            description="La gamme de lancement"
            href="/performance"
            className="mb-6"
          />
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {nutrition.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      <GoalsSection />

      {/* COLLECTIONS */}
      {collections.length > 0 && (
        <section className="nxt-container pb-12 md:pb-16">
          <SectionHeading title="Collections & drops" description="Les séries limitées NXT" href="/collections" className="mb-6" />
          <div className="flex gap-4 overflow-x-auto pb-2">
            {collections.slice(0, 5).map((collection) => (
              <Link
                key={collection.id}
                href={`/collections/${collection.slug}`}
                className="group relative flex h-64 w-52 shrink-0 flex-col justify-end overflow-hidden rounded-xl bg-ink p-5"
              >
                {collection.imageUrl && (
                  <Image
                    src={collection.imageUrl}
                    alt={collection.name}
                    fill
                    sizes="208px"
                    className="object-cover opacity-70 transition-opacity group-hover:opacity-50"
                  />
                )}
                <span className="nxt-campaign relative z-10 text-lg text-paper">{collection.name}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* CTA MEMBRES */}
      <section className="border-t border-line bg-bone py-14">
        <div className="nxt-container flex flex-col items-start gap-6 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="nxt-display text-xl md:text-2xl">Rejoins le mouvement NXT</h2>
            <p className="mt-1.5 max-w-md text-sm text-muted">
              Accès prioritaire aux drops, offres membres et contenu performance.
            </p>
          </div>
          <ButtonLink href="/register" variant="primary" size="lg">
            Créer un compte
          </ButtonLink>
        </div>
      </section>
    </>
  );
}
