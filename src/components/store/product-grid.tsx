import { ProductCard } from "@/components/store/product-card";
import type { ProductCard as ProductCardType } from "@/modules/catalog/types";

export function ProductGrid({ products }: { products: ProductCardType[] }) {
  if (products.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-line py-24 text-center">
        <p className="font-display text-xl font-bold">Aucun produit ici pour le moment</p>
        <p className="mt-1 text-sm text-muted">Revenez bientôt, de nouveaux drops arrivent.</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}
