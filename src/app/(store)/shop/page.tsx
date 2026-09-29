import type { Metadata } from "next";
import Link from "next/link";
import { ProductGrid } from "@/components/store/product-grid";
import { BreadcrumbJsonLd } from "@/lib/seo/json-ld";
import { listCategories, listProducts } from "@/modules/catalog/queries";
import { buildMetadata } from "@/lib/seo/metadata";
import { cn } from "@/lib/utils";
import type { CategoryKind } from "@/types/database";

export const metadata: Metadata = buildMetadata({
  title: "Boutique — Vêtements & Nutrition",
  description: "Toute la gamme NXT : vêtements techniques et nutrition sportive. Filtrez par catégorie et découvrez les nouveautés.",
  path: "/shop",
});

const SORT_OPTIONS = [
  { value: "newest", label: "Nouveautés" },
  { value: "price_asc", label: "Prix croissant" },
  { value: "price_desc", label: "Prix décroissant" },
] as const;

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<{ kind?: string; sort?: string; q?: string }>;
}) {
  const params = await searchParams;
  const kind = params.kind === "clothing" || params.kind === "nutrition" ? (params.kind as CategoryKind) : undefined;
  const sort = (params.sort as "newest" | "price_asc" | "price_desc") ?? "newest";

  const [{ products, total }, categories] = await Promise.all([
    listProducts({ kind, sort, search: params.q, limit: 48 }),
    listCategories(),
  ]);

  const kindFilters: { label: string; value: CategoryKind | undefined }[] = [
    { label: "Tout", value: undefined },
    { label: "Vêtements", value: "clothing" },
    { label: "Nutrition", value: "nutrition" },
  ];

  return (
    <div className="nxt-container py-10 md:py-16">
      <BreadcrumbJsonLd items={[{ name: "Accueil", path: "/" }, { name: "Boutique", path: "/shop" }]} />

      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted">{total} produits</p>
        <h1 className="nxt-display text-4xl md:text-5xl">{params.q ? `Résultats pour « ${params.q} »` : "Boutique"}</h1>
      </div>

      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-line pb-6">
        <div className="flex flex-wrap gap-2">
          {kindFilters.map((f) => {
            const isActive = f.value === kind;
            const href = f.value ? `/shop?kind=${f.value}` : "/shop";
            return (
              <Link
                key={f.label}
                href={href}
                className={cn(
                  "border px-5 py-2.5 text-xs font-semibold uppercase tracking-wide transition-colors",
                  isActive ? "border-ink bg-ink text-paper" : "border-line text-ink hover:border-ink"
                )}
              >
                {f.label}
              </Link>
            );
          })}
        </div>

        <form method="get" className="flex items-center gap-2">
          {kind && <input type="hidden" name="kind" value={kind} />}
          <label htmlFor="sort" className="text-xs font-semibold uppercase tracking-wide text-muted">
            Trier
          </label>
          <select
            id="sort"
            name="sort"
            defaultValue={sort}
            className="nxt-focus h-10 border border-line bg-paper px-3 text-sm"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </form>
      </div>

      <div className="grid gap-10 lg:grid-cols-[220px_1fr]">
        <aside className="hidden lg:block">
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted">Catégories</h2>
          <ul className="flex flex-col gap-2">
            {categories
              .filter((c) => !c.parentId)
              .map((cat) => (
                <li key={cat.id}>
                  <Link href={`/shop/${cat.slug}`} className="text-sm text-ink/80 hover:text-ink hover:underline">
                    {cat.name}
                  </Link>
                </li>
              ))}
          </ul>
        </aside>

        <ProductGrid products={products} />
      </div>
    </div>
  );
}
