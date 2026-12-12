import type { Metadata } from "next";
import { ProductGrid } from "@/components/store/product-grid";
import { SectionHeading } from "@/components/store/section-heading";
import { BreadcrumbJsonLd } from "@/lib/seo/json-ld";
import { buildMetadata } from "@/lib/seo/metadata";
import { notFound } from "next/navigation";
import { getNutritionEnabled } from "@/modules/content/settings";
import { listProducts } from "@/modules/catalog/queries";

export const metadata: Metadata = buildMetadata({
  title: "Performance — NXT Nutrition",
  description: "Whey, créatine, pre-workout et vitamines NXT. La nutrition sportive pensée pour accompagner votre progression.",
  path: "/performance",
});

export default async function PerformancePage() {
  if (!(await getNutritionEnabled())) notFound();
  const { products } = await listProducts({ kind: "nutrition", limit: 48 });

  return (
    <div>
      <section className="bg-ink py-20 text-paper md:py-28">
        <div className="nxt-container">
          <BreadcrumbJsonLd items={[{ name: "Accueil", path: "/" }, { name: "Performance", path: "/performance" }]} />
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.3em] text-paper/70">NXT Nutrition</p>
          <h1 className="max-w-2xl nxt-display text-4xl md:text-6xl">
            La nutrition qui accompagne votre progression.
          </h1>
          <p className="mt-5 max-w-lg text-paper/70">
            Formules pensées pour la performance et la récupération. Sans superflu, sans esbroufe marketing — juste ce dont votre corps a besoin.
          </p>
        </div>
      </section>

      <section className="nxt-container py-16 md:py-24">
        <SectionHeading title="Nutrition NXT" description="Toute la gamme performance" className="mb-6" />
        <ProductGrid products={products} />
      </section>
    </div>
  );
}
