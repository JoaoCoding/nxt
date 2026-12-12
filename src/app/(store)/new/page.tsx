import { NUTRITION_FORCED_OFF } from "@/lib/constants";
import type { Metadata } from "next";
import { ProductGrid } from "@/components/store/product-grid";
import { BreadcrumbJsonLd } from "@/lib/seo/json-ld";
import { buildMetadata } from "@/lib/seo/metadata";
import { listProducts } from "@/modules/catalog/queries";

export const metadata: Metadata = buildMetadata({
  title: "Nouveautés",
  description: NUTRITION_FORCED_OFF
    ? "Les dernières nouveautés NXT, triées par date de sortie."
    : "Les dernières nouveautés NXT : vêtements et nutrition, triés par date de sortie.",
  path: "/new",
});

export default async function NewArrivalsPage() {
  const { products, total } = await listProducts({ sort: "newest", limit: 48 });

  return (
    <div className="nxt-container py-10 md:py-16">
      <BreadcrumbJsonLd items={[{ name: "Accueil", path: "/" }, { name: "Nouveautés", path: "/new" }]} />
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted">{total} produits</p>
        <h1 className="nxt-display text-4xl md:text-5xl">Nouveautés</h1>
      </div>
      <ProductGrid products={products} />
    </div>
  );
}
