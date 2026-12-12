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
      <div className="relative aspect-[4/5] w-full overflow-hidden rounded-lg bg-bone">
        {product.image ? (
          <Image
            src={product.image.url}
            alt={product.image.alt}
            fill
            sizes="(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 25vw"
            className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm font-semibold tracking-[0.3em] text-muted">NXT</div>
        )}

        <div className="absolute left-3 top-3 flex flex-col items-start gap-1.5">
          {isUnavailable && <Badge variant="inverse">Indisponible</Badge>}
          {!isUnavailable && onSale && <Badge variant="accent">Promo</Badge>}
          {product.hasPreorder && <Badge variant="ink">Précommande</Badge>}
          {!isUnavailable && outOfStock && <Badge variant="inverse">Épuisé</Badge>}
        </div>

        <span
          aria-hidden
          className="absolute bottom-3 right-3 flex size-10 items-center justify-center rounded-full bg-ink text-paper shadow-sm transition-transform duration-300 group-hover:scale-110"
        >
          <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 8h12l-1 12H7L6 8Z" />
            <path d="M9 8V7a3 3 0 0 1 6 0v1" />
          </svg>
        </span>
      </div>

      <div className="mt-3.5">
        <h3 className="text-base font-medium leading-snug text-ink">{product.name}</h3>
        <p className="mt-0.5 text-sm text-muted">{product.kind === "nutrition" ? "Nutrition sportive" : "Vêtements techniques"}</p>
        <div className="mt-2 flex items-baseline gap-2">
          {isUnavailable ? (
            <span className="text-sm font-semibold text-muted">Indisponible</span>
          ) : (
            <>
              <span className="text-base font-bold text-ink">{formatMoney(product.priceFromCents)}</span>
              {onSale && <span className="text-sm text-muted line-through">{formatMoney(product.compareAtPriceCents!)}</span>}
            </>
          )}
        </div>
      </div>
    </Link>
  );
}
