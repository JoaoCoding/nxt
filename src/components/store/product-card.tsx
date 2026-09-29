import Image from "next/image";
import Link from "next/link";
import { formatMoney } from "@/lib/money";
import { Badge } from "@/components/ui/badge";
import type { ProductCard as ProductCardType } from "@/modules/catalog/types";

export function ProductCard({ product }: { product: ProductCardType }) {
  const outOfStock = product.totalStock <= 0 && !product.hasPreorder;
  const onSale = product.compareAtPriceCents && product.compareAtPriceCents > product.priceFromCents;
  // Prix à 0 = fiche encore incomplète : on n'affiche ni prix ni promesse d'achat.
  const isUnavailable = product.priceFromCents <= 0;

  return (
    <Link href={`/products/${product.slug}`} className="group block">
      {/* Tuile gris clair à coins arrondis, le produit détouré au centre (registre ESN) */}
      <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-bone">
        {product.image ? (
          <Image
            src={product.image.url}
            alt={product.image.alt}
            fill
            sizes="(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 25vw"
            className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm font-semibold text-muted">NXT</div>
        )}

        <div className="absolute left-3 top-3 flex flex-col items-start gap-1.5">
          {isUnavailable && <Badge variant="inverse">Indisponible</Badge>}
          {!isUnavailable && onSale && <Badge variant="accent">Promo</Badge>}
          {product.hasPreorder && <Badge variant="ink">Précommande</Badge>}
          {!isUnavailable && outOfStock && <Badge variant="inverse">Épuisé</Badge>}
        </div>
      </div>

      <div className="mt-3">
        <h3 className="text-sm font-semibold leading-snug text-ink group-hover:underline">{product.name}</h3>
        <p className="mt-0.5 line-clamp-1 text-xs text-muted">
          {product.kind === "nutrition" ? "Nutrition NXT" : "Vêtements NXT"}
        </p>
        <div className="mt-2 flex items-baseline gap-2">
          {isUnavailable ? (
            <span className="text-sm font-semibold text-muted">Indisponible</span>
          ) : (
            <>
              <span className="text-sm font-bold text-ink">{formatMoney(product.priceFromCents)}</span>
              {onSale && <span className="text-xs text-muted line-through">{formatMoney(product.compareAtPriceCents!)}</span>}
            </>
          )}
        </div>
      </div>
    </Link>
  );
}
