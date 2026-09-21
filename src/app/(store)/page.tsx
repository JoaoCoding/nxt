import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui/button";
import { ProductCard } from "@/components/store/product-card";
import { SectionHeading } from "@/components/store/section-heading";
import { GoalsSection } from "@/components/store/goals-section";
import { Countdown } from "@/components/store/countdown";
import { listProducts, listCollections, getNextEndingPreorder } from "@/modules/catalog/queries";
import { buildMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildMetadata({
  title: "NXT — More than clothes.",
  description: "NXT réunit apparel premium et nutrition sportive dans une seule marque de performance. Découvrez les derniers drops et la nutrition NXT.",
  path: "/",
});

export default async function HomePage() {
  const [{ products: featured }, { products: newest }, collections, nextPreorder] = await Promise.all([
    listProducts({ featuredOnly: true, limit: 4 }),
    listProducts({ sort: "newest", limit: 4 }),
    listCollections(),
    getNextEndingPreorder(),
  ]);

  return (
    <>
      {/* HERO — bandeau de campagne, volontairement court : les produits doivent
          apparaître dès le premier écran, comme sur les deux références. */}
      <section className="relative isolate flex min-h-[420px] items-center overflow-hidden bg-ink text-paper md:min-h-[520px]">
        <Image
          src="/placeholders/hero.svg"
          alt=""
          fill
          priority
          sizes="100vw"
          className="-z-10 object-cover opacity-90"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-ink/85 via-ink/50 to-transparent" />

        <div className="nxt-container w-full py-12">
          <p className="nxt-label mb-4 text-paper/70">Nouveau drop — Archive 001</p>
          <h1 className="nxt-campaign max-w-xl text-4xl md:text-6xl">More than clothes.</h1>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-paper/75">
            Apparel technique et nutrition de performance, pensés pour ceux qui progressent.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <ButtonLink href="/shop/clothing" variant="inverse" size="lg">
              Acheter
            </ButtonLink>
            <ButtonLink href="/performance" variant="outlineInverse" size="lg">
              Nutrition
            </ButtonLink>
          </div>
          {nextPreorder && (
            <div className="mt-8">
              <Countdown target={nextPreorder.endsAt} label={`${nextPreorder.name} — fin dans`} />
            </div>
          )}
        </div>
      </section>

      {/* MEILLEURES VENTES — directement sous le hero */}
      {featured.length > 0 && (
        <section className="nxt-container py-12 md:py-16">
          <SectionHeading
            title="Nos meilleures ventes"
            description="Particulièrement appréciés"
            href="/shop"
            className="mb-6"
          />
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {featured.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* CLOTHING / NUTRITION */}
      <section className="nxt-container pb-12 md:pb-16">
        <div className="grid gap-4 md:grid-cols-2">
          {[
            {
              href: "/shop/clothing",
              label: "Clothing",
              title: "NXT Clothing",
              copy: "Oversized, activewear, seamless.",
              image: "/placeholders/tile-clothing.svg",
            },
            {
              href: "/performance",
              label: "Nutrition",
              title: "NXT Nutrition",
              copy: "Whey, créatine, pre-workout.",
              image: "/placeholders/tile-nutrition.svg",
            },
          ].map((tile) => (
            <Link
              key={tile.href}
              href={tile.href}
              className="group relative flex aspect-[16/9] flex-col justify-end overflow-hidden rounded-xl bg-ink p-7"
            >
              <Image
                src={tile.image}
                alt={tile.title}
                fill
                sizes="(max-width: 768px) 100vw, 50vw"
                className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/20 to-transparent" />
              <div className="relative z-10 text-paper">
                <h3 className="nxt-campaign text-2xl md:text-3xl">{tile.title}</h3>
                <p className="mt-1.5 text-sm text-paper/75">{tile.copy}</p>
                <span className="mt-4 inline-flex rounded-full bg-paper px-5 py-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-ink">
                  Acheter
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* NOUVEAUTÉS */}
      {newest.length > 0 && (
        <section className="border-y border-line bg-bone py-12 md:py-16">
          <div className="nxt-container">
            <SectionHeading title="Nos nouveautés" description="Les derniers arrivages NXT" href="/new" className="mb-6" />
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              {newest.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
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
