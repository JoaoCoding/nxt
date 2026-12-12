import Image from "next/image";
import Link from "next/link";
import { ProductCard } from "@/components/store/product-card";
import type { ProductCard as ProductCardType } from "@/modules/catalog/types";

export type GridPromo = {
  title: string;
  subtitle: string;
  label: string;
  href: string;
  imageUrl: string;
  focalClass?: string;
};

/** Tuile photo glissée dans la grille : elle prend la hauteur de la rangée, comme chez ESN. */
function PromoTile({ promo }: { promo: GridPromo }) {
  return (
    <Link
      href={promo.href}
      className="group relative flex min-h-[22rem] w-full flex-col items-center justify-end overflow-hidden rounded-lg bg-ink p-6 text-center text-paper"
    >
      <Image
        src={promo.imageUrl}
        alt=""
        fill
        sizes="(max-width: 768px) 50vw, 25vw"
        className={`object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04] ${promo.focalClass ?? ""}`}
      />
      <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/30 to-ink/10" />
      <div className="relative">
        <h3 className="nxt-campaign text-2xl md:text-[1.75rem]">{promo.title}</h3>
        <p className="mt-2 text-sm text-paper/80">{promo.subtitle}</p>
        <span className="mt-5 inline-flex rounded-full bg-paper px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.08em] text-ink transition-transform duration-300 group-hover:scale-105">
          {promo.label}
        </span>
      </div>
    </Link>
  );
}

export function ProductGrid({ products, promo, promoAt = 3 }: { products: ProductCardType[]; promo?: GridPromo; promoAt?: number }) {
  if (products.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-line py-24 text-center">
        <p className="nxt-display text-xl">Aucun produit ici pour le moment</p>
        <p className="mt-1 text-sm text-muted">Revenez bientôt, de nouveaux drops arrivent.</p>
      </div>
    );
  }

  const cells = products.map((product) => <ProductCard key={product.id} product={product} />);
  if (promo) cells.splice(Math.min(promoAt, cells.length), 0, <PromoTile key="promo" promo={promo} />);

  return <div className="grid grid-cols-2 gap-x-3 gap-y-10 md:grid-cols-3 md:gap-x-6 md:gap-y-12 xl:grid-cols-4">{cells}</div>;
}
