import type { Metadata } from "next";
import Link from "next/link";
import { ProductGrid } from "@/components/store/product-grid";
import { ShopSort } from "@/components/store/shop-sort";
import { BreadcrumbJsonLd } from "@/lib/seo/json-ld";
import { listProducts } from "@/modules/catalog/queries";
import { FOCAL_POINT_CLASSES, getNutritionEnabled, getUniverseTiles } from "@/modules/content/settings";
import { buildMetadata } from "@/lib/seo/metadata";
import { NUTRITION_FORCED_OFF } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { CategoryKind } from "@/types/database";

export const metadata: Metadata = buildMetadata({
  title: NUTRITION_FORCED_OFF ? "Boutique — Vêtements" : "Boutique — Vêtements & Nutrition",
  description: NUTRITION_FORCED_OFF
    ? "Toute la gamme NXT : vêtements techniques. Filtrez par catégorie et découvrez les nouveautés."
    : "Toute la gamme NXT : vêtements techniques et nutrition sportive. Filtrez par catégorie et découvrez les nouveautés.",
  path: "/shop",
});

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<{ kind?: string; sort?: string; q?: string }>;
}) {
  const params = await searchParams;
  const kind = params.kind === "clothing" || params.kind === "nutrition" ? (params.kind as CategoryKind) : undefined;
  const sort = (params.sort as "newest" | "price_asc" | "price_desc") ?? "newest";

  const nutritionEnabled = await getNutritionEnabled();
  const [{ products, total }, tiles] = await Promise.all([
    listProducts({ kind, sort, search: params.q, limit: 48 }),
    getUniverseTiles(),
  ]);

  const buildHref = (value?: CategoryKind) => {
    const qs = new URLSearchParams();
    if (value) qs.set("kind", value);
    if (params.sort) qs.set("sort", params.sort);
    if (params.q) qs.set("q", params.q);
    const str = qs.toString();
    return str ? `/shop?${str}` : "/shop";
  };

  const kindFilters: { label: string; value: CategoryKind | undefined }[] = [
    { label: "Tout", value: undefined },
    ...(nutritionEnabled ? [{ label: "Nutrition", value: "nutrition" as CategoryKind }] : []),
    { label: "Vêtements", value: "clothing" },
  ];

  // Tuile photo glissée dans la grille (comme chez ESN) : on reprend une tuile d'univers de l'accueil.
  const promoTile = !params.q && !kind ? tiles.find((t) => t.enabled && t.imageUrl) : undefined;

  return (
    <div className="nxt-container pb-20 pt-8 md:pb-28 md:pt-12">
      <BreadcrumbJsonLd items={[{ name: "Accueil", path: "/" }, { name: "Boutique", path: "/shop" }]} />

      <h1 className="text-[1.75rem] font-medium leading-tight tracking-tight md:text-[2rem]">
        {params.q ? `Résultats pour « ${params.q} »` : "Boutique"}
      </h1>
      {!params.q && (
        <p className="mt-4 max-w-4xl text-sm leading-relaxed text-ink/80">
          Toute la gamme NXT : vêtements techniques{nutritionEnabled ? " et nutrition sportive" : ""}. Des pièces{nutritionEnabled ? " et des formules" : ""} pensées pour ceux qui
          progressent, développées pour l&apos;effort et portées au quotidien. Découvrez nos nouveautés et les produits du premier drop.
        </p>
      )}

      <nav aria-label="Univers" className="-mx-4 mt-6 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] md:mx-0 md:px-0 [&::-webkit-scrollbar]:hidden">
        {kindFilters.map((f) => {
          const active = f.value === kind;
          return (
            <Link
              key={f.label}
              href={buildHref(f.value)}
              aria-current={active ? "page" : undefined}
              className={cn(
                "shrink-0 rounded-full border px-4 py-1.5 text-sm transition-colors",
                active ? "border-ink bg-ink text-paper" : "border-line text-ink hover:border-ink"
              )}
            >
              {f.label}
            </Link>
          );
        })}
      </nav>

      <div className="mb-8 mt-6 flex items-center justify-between gap-4 border-b border-line pb-5">
        <ShopSort value={sort} />
        <p className="whitespace-nowrap text-sm text-ink">
          ({total} {total > 1 ? "produits" : "produit"})
        </p>
      </div>

      <ProductGrid
        products={products}
        promo={
          promoTile
            ? {
                title: promoTile.title,
                subtitle: promoTile.subtitle,
                label: promoTile.ctaLabel || "Découvrir",
                href: promoTile.href,
                imageUrl: promoTile.imageUrl,
                focalClass: FOCAL_POINT_CLASSES[promoTile.focalPoint ?? "center"],
              }
            : undefined
        }
        promoAt={3}
      />
    </div>
  );
}
