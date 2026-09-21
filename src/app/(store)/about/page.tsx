import type { Metadata } from "next";
import { BreadcrumbJsonLd } from "@/lib/seo/json-ld";
import { buildMetadata } from "@/lib/seo/metadata";
import { ButtonLink } from "@/components/ui/button";

export const metadata: Metadata = buildMetadata({
  title: "About",
  description: "NXT est une marque de performance qui réunit apparel et nutrition sportive pour ceux qui veulent progresser.",
  path: "/about",
});

const pillars = [
  { title: "Physique", copy: "Des vêtements techniques conçus pour bouger, transpirer, et durer." },
  { title: "Performance", copy: "Une nutrition sportive pensée pour la récupération et la progression réelle." },
  { title: "Discipline", copy: "Une esthétique minimaliste, sans superflu, pensée pour ceux qui avancent chaque jour." },
  { title: "Communauté", copy: "Une marque construite avec et pour ceux qui progressent ensemble." },
];

export default function AboutPage() {
  return (
    <div>
      <BreadcrumbJsonLd items={[{ name: "Accueil", path: "/" }, { name: "About", path: "/about" }]} />

      <section className="bg-ink py-24 text-paper md:py-32">
        <div className="nxt-container">
          <p className="mb-4 text-xs font-semibold uppercase tracking-[0.3em] text-volt">NXT</p>
          <h1 className="max-w-3xl font-display text-4xl font-black leading-[0.95] tracking-tight md:text-6xl">
            Une marque pour les personnes qui veulent progresser.
          </h1>
        </div>
      </section>

      <section className="nxt-container py-16 md:py-24">
        <p className="max-w-2xl text-lg leading-relaxed text-ink/80">
          NXT réunit deux univers : l&apos;apparel et le lifestyle d&apos;une part, la nutrition sportive et la performance d&apos;autre part.
          Ce n&apos;est pas une marque de vêtements qui vend aussi des compléments — c&apos;est une seule marque, construite pour accompagner
          la progression, sous toutes ses formes : physique, mentale, quotidienne.
        </p>

        <div className="mt-16 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {pillars.map((pillar) => (
            <div key={pillar.title} className="rounded-2xl border border-line p-6">
              <h2 className="font-display text-xl font-black">{pillar.title}</h2>
              <p className="mt-2 text-sm text-muted">{pillar.copy}</p>
            </div>
          ))}
        </div>

        <div className="mt-16 flex flex-wrap gap-4">
          <ButtonLink href="/shop" variant="primary" size="lg">
            Découvrir le Shop
          </ButtonLink>
          <ButtonLink href="/performance" variant="outline" size="lg">
            Découvrir la Nutrition
          </ButtonLink>
        </div>
      </section>
    </div>
  );
}
