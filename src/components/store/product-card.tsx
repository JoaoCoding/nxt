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
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-bone">
        {product.image ? (
          <Image
            src={product.image.url}
            alt={product.image.alt}
            fill
            sizes="(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 25vw"
            className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
          />
        ) : (
          <div className="nxt-label flex h-full items-center justify-center text-muted">NXT</div>
        )}

        <div className="absolute left-0 top-0 flex flex-col items-start gap-px">
          {onSale && <Badge variant="ink">Promo</Badge>}
          {product.hasPreorder && <Badge variant="ink">Précommande</Badge>}
          {outOfStock && <Badge variant="inverse">Épuisé</Badge>}
        </div>
      </div>

      <div className="mt-3">
        <p className="nxt-label text-muted">{product.kind === "nutrition" ? "Nutrition" : "Clothing"}</p>
        <h3 className="mt-1.5 text-sm font-semibold leading-snug text-ink">{product.name}</h3>
        <div className="mt-1 flex items-baseline gap-2">
          <span className="text-sm font-semibold">{formatMoney(product.priceFromCents)}</span>
          {onSale && <span className="text-xs text-muted line-through">{formatMoney(product.compareAtPriceCents!)}</span>}
        </div>
      </div>
    </Link>
  );
}
