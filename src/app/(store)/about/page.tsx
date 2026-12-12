import type { Metadata } from "next";
import { BreadcrumbJsonLd } from "@/lib/seo/json-ld";
import { buildMetadata } from "@/lib/seo/metadata";
import { ButtonLink } from "@/components/ui/button";

export const metadata: Metadata = buildMetadata({
  title: "À propos",
  description: "NXT est une marque de performance pour ceux qui veulent progresser.",
  path: "/about",
});

const pillars = [
  { title: "Physique", copy: "Des vêtements techniques conçus pour bouger, transpirer, et durer." },
  { title: "Discipline", copy: "Une esthétique minimaliste, sans superflu, pensée pour ceux qui avancent chaque jour." },
  { title: "Communauté", copy: "Une marque construite avec et pour ceux qui progressent ensemble." },
];

export default function AboutPage() {
  return (
    <div>
      <BreadcrumbJsonLd items={[{ name: "Accueil", path: "/" }, { name: "À propos", path: "/about" }]} />

      <section className="bg-ink py-24 text-paper md:py-32">
        <div className="nxt-container">
          <p className="mb-4 text-xs font-semibold uppercase tracking-[0.3em] text-paper/70">NXT</p>
          <h1 className="max-w-3xl nxt-display text-4xl md:text-6xl">
            Une marque pour les personnes qui veulent progresser.
          </h1>
        </div>
      </section>

      <section className="nxt-container py-16 md:py-24">
        <p className="max-w-2xl text-lg leading-relaxed text-ink/80">
          NXT est une marque construite pour accompagner la progression, sous toutes ses formes : physique, mentale, quotidienne.
        </p>

        <div className="mt-16 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {pillars.map((pillar) => (
            <div key={pillar.title} className="border border-line p-6">
              <h2 className="nxt-display text-xl">{pillar.title}</h2>
              <p className="mt-2 text-sm text-muted">{pillar.copy}</p>
            </div>
          ))}
        </div>

        <div className="mt-16 flex flex-wrap gap-4">
          <ButtonLink href="/shop" variant="primary" size="lg">
            Découvrir la boutique
          </ButtonLink>
        </div>
      </section>
    </div>
  );
}
