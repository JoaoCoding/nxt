import type { Metadata } from "next";
import { BreadcrumbJsonLd } from "@/lib/seo/json-ld";
import { buildMetadata } from "@/lib/seo/metadata";
import { NUTRITION_FORCED_OFF } from "@/lib/constants";
import { ButtonLink } from "@/components/ui/button";
import { getNutritionEnabled } from "@/modules/content/settings";

export const metadata: Metadata = buildMetadata({
  title: "À propos",
  description: NUTRITION_FORCED_OFF
    ? "NXT est une marque de performance pour ceux qui veulent progresser."
    : "NXT est une marque de performance qui réunit vêtements et nutrition sportive pour ceux qui veulent progresser.",
  path: "/about",
});

const pillars: { title: string; copy: string; nutrition?: boolean }[] = [
  { title: "Physique", copy: "Des vêtements techniques conçus pour bouger, transpirer, et durer." },
  { title: "Discipline", copy: "Une esthétique minimaliste, sans superflu, pensée pour ceux qui avancent chaque jour." },
  { title: "Performance", copy: "Une nutrition sportive pensée pour la récupération et la progression réelle.", nutrition: true },
  { title: "Communauté", copy: "Une marque construite avec et pour ceux qui progressent ensemble." },
];

export default async function AboutPage() {
  const nutritionEnabled = await getNutritionEnabled();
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
          {nutritionEnabled
            ? "NXT réunit deux univers : les vêtements et le lifestyle d'une part, la nutrition sportive et la performance d'autre part. Ce n'est pas une marque de vêtements qui vend aussi des compléments — c'est une seule marque, construite pour accompagner la progression, sous toutes ses formes : physique, mentale, quotidienne."
            : "NXT est une marque construite pour accompagner la progression, sous toutes ses formes : physique, mentale, quotidienne."}
        </p>

        <div className="mt-16 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {pillars.filter((pillar) => nutritionEnabled || !pillar.nutrition).map((pillar) => (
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
          {nutritionEnabled && (
            <ButtonLink href="/performance" variant="outline" size="lg">
              Découvrir la Nutrition
            </ButtonLink>
          )}
        </div>
      </section>
    </div>
  );
}
