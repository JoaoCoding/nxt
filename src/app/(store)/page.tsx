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

const marqueeWords = ["PERFORMANCE", "LIFESTYLE", "DISCIPLINE", "COMMUNITY", "PROGRESS"];

export default async function HomePage() {
  const [{ products: featured }, collections, nextPreorder] = await Promise.all([
    listProducts({ featuredOnly: true, limit: 8 }),
    listCollections(),
    getNextEndingPreorder(),
  ]);

  return (
    <>
      {/* HERO */}
      <section className="relative overflow-hidden bg-ink text-paper">
        <div className="nxt-container relative z-10 flex min-h-[85vh] flex-col justify-center py-24 md:min-h-[90vh]">
          <p className="animate-fade-up mb-4 text-xs font-semibold uppercase tracking-[0.3em] text-volt">Nouveau drop · Archive 001</p>
          <h1 className="animate-fade-up font-display text-[15vw] font-black uppercase leading-[0.88] tracking-tight md:text-[9vw] lg:text-[7.5rem]">
            More than
            <br />
            clothes.
          </h1>
          <p className="animate-fade-up mt-6 max-w-md text-base text-paper/70">
            Apparel technique et nutrition de performance, pensés pour ceux qui progressent — physiquement, mentalement, chaque jour.
          </p>
          <div className="animate-fade-up mt-8 flex flex-wrap gap-3">
            <ButtonLink href="/shop" variant="volt" size="lg">
              Shop Clothing
            </ButtonLink>
            <ButtonLink href="/performance" variant="outline" size="lg" className="border-paper/40 text-paper hover:bg-paper hover:text-ink">
              Shop Nutrition
            </ButtonLink>
          </div>
          {nextPreorder && (
            <div className="animate-fade-up mt-10">
              <Countdown target={nextPreorder.endsAt} label={`${nextPreorder.name} se termine dans`} />
            </div>
          )}
        </div>
        <div className="pointer-events-none absolute inset-y-0 right-0 hidden w-1/2 opacity-40 lg:block">
          <Image src="https://picsum.photos/seed/nxt-hero/1200/1600" alt="" fill className="object-cover" priority />
        </div>
      </section>

      {/* MARQUEE */}
      <div className="overflow-hidden border-b border-line bg-volt py-3">
        <div className="flex w-max animate-marquee gap-8">
          {[...marqueeWords, ...marqueeWords, ...marqueeWords, ...marqueeWords].map((word, i) => (
            <span key={i} className="font-display text-sm font-black uppercase tracking-widest text-volt-ink">
              {word} <span className="mx-2">✦</span>
            </span>
          ))}
        </div>
      </div>

      {/* CLOTHING / NUTRITION SPLIT */}
      <section className="nxt-container py-16 md:py-24">
        <SectionHeading eyebrow="L'écosystème NXT" title="Performance + Lifestyle" className="mb-10" />
        <div className="grid gap-4 md:grid-cols-2">
          <Link href="/shop/clothing" className="group relative flex aspect-[4/5] flex-col justify-end overflow-hidden rounded-2xl bg-bone p-8 md:aspect-[16/10]">
            <Image
              src="https://picsum.photos/seed/nxt-clothing/1000/900"
              alt="NXT Clothing"
              fill
              className="object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/10 to-transparent" />
            <div className="relative z-10 text-paper">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-volt">01 — Clothing</p>
              <h3 className="font-display text-3xl font-black">NXT Clothing</h3>
              <p className="mt-1 text-sm text-paper/70">Oversized, activewear, seamless.</p>
            </div>
          </Link>
          <Link href="/performance" className="group relative flex aspect-[4/5] flex-col justify-end overflow-hidden rounded-2xl bg-bone p-8 md:aspect-[16/10]">
            <Image
              src="https://picsum.photos/seed/nxt-nutrition/1000/900"
              alt="NXT Nutrition"
              fill
              className="object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/10 to-transparent" />
            <div className="relative z-10 text-paper">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-volt">02 — Nutrition</p>
              <h3 className="font-display text-3xl font-black">NXT Nutrition</h3>
              <p className="mt-1 text-sm text-paper/70">Whey, créatine, pre-workout.</p>
            </div>
          </Link>
        </div>
      </section>

      <GoalsSection />

      {/* FEATURED PRODUCTS */}
      {featured.length > 0 && (
        <section className="nxt-container py-16 md:py-24">
          <SectionHeading eyebrow="Sélection" title="Best Sellers" href="/shop" className="mb-10" />
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4">
            {featured.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* COLLECTIONS */}
      {collections.length > 0 && (
        <section className="bg-bone py-16 md:py-24">
          <div className="nxt-container">
            <SectionHeading eyebrow="Drops" title="Collections" href="/collections" className="mb-10" />
            <div className="flex gap-4 overflow-x-auto pb-2">
              {collections.slice(0, 5).map((collection) => (
                <Link
                  key={collection.id}
                  href={`/collections/${collection.slug}`}
                  className="group relative flex h-72 w-56 shrink-0 flex-col justify-end overflow-hidden rounded-2xl bg-ink p-6"
                >
                  {collection.imageUrl && (
                    <Image src={collection.imageUrl} alt={collection.name} fill className="object-cover opacity-60 transition-opacity group-hover:opacity-40" />
                  )}
                  <span className="relative z-10 font-display text-xl font-bold text-paper">{collection.name}</span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* CTA BANNER */}
      <section className="nxt-container py-16 md:py-24">
        <div className="flex flex-col items-start gap-6 rounded-2xl bg-ink px-8 py-14 text-paper md:flex-row md:items-center md:justify-between md:px-16">
          <div>
            <h2 className="font-display text-3xl font-black md:text-4xl">Rejoins le mouvement NXT.</h2>
            <p className="mt-2 max-w-md text-paper/70">Accès prioritaire aux drops, offres membres et contenu performance.</p>
          </div>
          <ButtonLink href="/account/register" variant="volt" size="lg">
            Créer un compte
          </ButtonLink>
        </div>
      </section>
    </>
  );
}
