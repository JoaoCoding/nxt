import Image from "next/image";
import Link from "next/link";
import { formatMoney } from "@/lib/money";
import { Badge } from "@/components/ui/badge";
import type { ProductCard as ProductCardType } from "@/modules/catalog/types";

export function ProductCard({ product }: { product: ProductCardType }) {
  const outOfStock = product.totalStock <= 0 && !product.hasPreorder;
  const onSale = product.compareAtPriceCents && product.compareAtPriceCents > product.priceFromCents;

  return (
    <Link href={`/products/${product.slug}`} className="group block">
      <div className="relative aspect-[4/5] w-full overflow-hidden rounded-xl bg-bone">
        {product.image ? (
          <Image
            src={product.image.url}
            alt={product.image.alt}
            fill
            sizes="(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 25vw"
            className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
          />
        ) : (
          <div className="flex h-full items-center justify-center font-display text-sm text-muted">NXT</div>
        )}

        <div className="absolute left-3 top-3 flex flex-col gap-2">
          {onSale && <Badge variant="volt">Promo</Badge>}
          {product.hasPreorder && <Badge variant="ink">Précommande</Badge>}
          {outOfStock && <Badge variant="subtle">Épuisé</Badge>}
        </div>
      </div>

      <div className="mt-3 flex items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-ink">{product.name}</h3>
          <p className="mt-0.5 text-xs uppercase tracking-wide text-muted">{product.kind === "nutrition" ? "Nutrition" : "Clothing"}</p>
        </div>
        <div className="flex flex-col items-end text-sm">
          <span className="font-semibold">{formatMoney(product.priceFromCents)}</span>
          {onSale && <span className="text-xs text-muted line-through">{formatMoney(product.compareAtPriceCents!)}</span>}
        </div>
      </div>
    </Link>
  );
}
