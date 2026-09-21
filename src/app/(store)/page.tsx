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

const MARQUEE_WORDS = ["PERFORMANCE", "LIFESTYLE", "DISCIPLINE", "COMMUNITY", "PROGRESS"];

export default async function HomePage() {
  const [{ products: featured }, collections, nextPreorder] = await Promise.all([
    listProducts({ featuredOnly: true, limit: 8 }),
    listCollections(),
    getNextEndingPreorder(),
  ]);

  return (
    <>
      {/* HERO — image plein cadre, texte en surimpression */}
      <section className="relative isolate flex min-h-[88vh] items-end overflow-hidden bg-ink text-paper">
        <Image
          src="https://picsum.photos/seed/nxt-hero/1800/1400"
          alt=""
          fill
          priority
          sizes="100vw"
          className="-z-10 object-cover opacity-65"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink via-ink/40 to-ink/20" />

        <div className="nxt-container w-full pb-16 pt-32 md:pb-24">
          <p className="animate-fade-up nxt-label mb-5 text-paper/70">Nouveau drop — Archive 001</p>
          <h1 className="animate-fade-up nxt-display max-w-5xl text-[17vw] md:text-[11vw] lg:text-[8.5rem]">
            More than clothes.
          </h1>
          <p className="animate-fade-up mt-6 max-w-lg text-sm leading-relaxed text-paper/75 md:text-base">
            Apparel technique et nutrition de performance, pensés pour ceux qui progressent — physiquement, mentalement, chaque jour.
          </p>
          <div className="animate-fade-up mt-9 flex flex-wrap gap-3">
            <ButtonLink href="/shop/clothing" variant="inverse" size="lg">
              Shop Clothing
            </ButtonLink>
            <ButtonLink href="/performance" variant="outlineInverse" size="lg">
              Shop Nutrition
            </ButtonLink>
          </div>
          {nextPreorder && (
            <div className="animate-fade-up mt-12">
              <Countdown target={nextPreorder.endsAt} label={`${nextPreorder.name} — fin dans`} />
            </div>
          )}
        </div>
      </section>

      {/* BANDEAU DÉFILANT */}
      <div className="overflow-hidden bg-ink py-3">
        <div className="flex w-max animate-marquee">
          {[...MARQUEE_WORDS, ...MARQUEE_WORDS, ...MARQUEE_WORDS, ...MARQUEE_WORDS].map((word, i) => (
            <span key={i} className="nxt-label flex items-center text-paper">
              {word}
              <span className="mx-6 text-paper/40">/</span>
            </span>
          ))}
        </div>
      </div>

      {/* CLOTHING / NUTRITION */}
      <section className="nxt-container py-14 md:py-20">
        <SectionHeading eyebrow="L'écosystème NXT" title="Performance + Lifestyle" className="mb-8" />
        <div className="grid gap-3 md:grid-cols-2">
          {[
            {
              href: "/shop/clothing",
              index: "01",
              label: "Clothing",
              title: "NXT Clothing",
              copy: "Oversized, activewear, seamless.",
              image: "https://picsum.photos/seed/nxt-clothing/1200/900",
            },
            {
              href: "/performance",
              index: "02",
              label: "Nutrition",
              title: "NXT Nutrition",
              copy: "Whey, créatine, pre-workout.",
              image: "https://picsum.photos/seed/nxt-nutrition/1200/900",
            },
          ].map((tile) => (
            <Link
              key={tile.href}
              href={tile.href}
              className="group relative flex aspect-[4/5] flex-col justify-end overflow-hidden bg-ink p-8 md:aspect-[16/10]"
            >
              <Image
                src={tile.image}
                alt={tile.title}
                fill
                sizes="(max-width: 768px) 100vw, 50vw"
                className="object-cover opacity-75 transition-transform duration-700 group-hover:scale-[1.03]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/25 to-transparent" />
              <div className="relative z-10 text-paper">
                <p className="nxt-label text-paper/70">
                  {tile.index} — {tile.label}
                </p>
                <h3 className="nxt-display mt-2 text-3xl md:text-4xl">{tile.title}</h3>
                <p className="mt-2 text-sm text-paper/70">{tile.copy}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <GoalsSection />

      {/* BEST SELLERS */}
      {featured.length > 0 && (
        <section className="nxt-container py-14 md:py-20">
          <SectionHeading eyebrow="Sélection" title="Best Sellers" href="/shop" className="mb-8" />
          <div className="grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-4">
            {featured.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* COLLECTIONS */}
      {collections.length > 0 && (
        <section className="border-y border-line bg-bone py-14 md:py-20">
          <div className="nxt-container">
            <SectionHeading eyebrow="Drops" title="Collections" href="/collections" className="mb-8" />
            <div className="flex gap-3 overflow-x-auto pb-2">
              {collections.slice(0, 5).map((collection) => (
                <Link
                  key={collection.id}
                  href={`/collections/${collection.slug}`}
                  className="group relative flex h-80 w-60 shrink-0 flex-col justify-end overflow-hidden bg-ink p-6"
                >
                  {collection.imageUrl && (
                    <Image
                      src={collection.imageUrl}
                      alt={collection.name}
                      fill
                      sizes="240px"
                      className="object-cover opacity-65 transition-opacity group-hover:opacity-45"
                    />
                  )}
                  <span className="nxt-display relative z-10 text-xl text-paper">{collection.name}</span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* CTA */}
      <section className="bg-ink py-16 text-paper md:py-24">
        <div className="nxt-container flex flex-col items-start gap-8 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="nxt-display text-3xl md:text-5xl">Rejoins le mouvement NXT</h2>
            <p className="mt-3 max-w-md text-sm text-paper/70">Accès prioritaire aux drops, offres membres et contenu performance.</p>
          </div>
          <ButtonLink href="/register" variant="inverse" size="lg">
            Créer un compte
          </ButtonLink>
        </div>
      </section>
    </>
  );
}
