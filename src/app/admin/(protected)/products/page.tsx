import Image from "next/image";
import Link from "next/link";
import { AdminPageHeader } from "@/components/admin/page-header";
import { Badge } from "@/components/ui/badge";
import { ButtonLink, Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { formatMoney } from "@/lib/money";
import { requirePermission } from "@/lib/auth/rbac";
import { listAdminProducts } from "@/modules/admin/products/queries";
import { bulkUpdateProductStatusAction } from "@/modules/admin/products/actions";

const STATUS_VARIANT: Record<string, "outline" | "success" | "subtle"> = {
  draft: "subtle",
  active: "success",
  archived: "outline",
};

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; kind?: string }>;
}) {
  await requirePermission("products:read");
  const params = await searchParams;
  const { products, total } = await listAdminProducts({
    q: params.q,
    status: params.status as never,
    kind: params.kind as never,
  });

  return (
    <div>
      <AdminPageHeader
        title="Produits"
        description={`${total} produits`}
        actions={<ButtonLink href="/admin/products/new">Nouveau produit</ButtonLink>}
      />

      <form method="get" className="mb-6 flex flex-wrap gap-3">
        <Input name="q" placeholder="Rechercher un produit…" defaultValue={params.q} className="max-w-xs" />
        <Select name="status" defaultValue={params.status ?? ""}>
          <option value="">Tous les statuts</option>
          <option value="draft">Brouillon</option>
          <option value="active">Actif</option>
          <option value="archived">Archivé</option>
        </Select>
        <Select name="kind" defaultValue={params.kind ?? ""}>
          <option value="">Tous les types</option>
          <option value="clothing">Clothing</option>
          <option value="nutrition">Nutrition</option>
        </Select>
        <Button type="submit" variant="outline">
          Filtrer
        </Button>
      </form>

      <form action={bulkUpdateProductStatusAction} className="overflow-x-auto border border-line bg-paper">
        <div className="flex items-center gap-3 border-b border-line px-4 py-3">
          <Select name="status" className="w-auto">
            <option value="active">Passer en actif</option>
            <option value="draft">Passer en brouillon</option>
            <option value="archived">Archiver</option>
          </Select>
          <Button type="submit" variant="subtle" size="sm">
            Appliquer à la sélection
          </Button>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-muted">
              <th className="w-10 px-4 py-3"></th>
              <th className="px-2 py-3">Produit</th>
              <th className="px-2 py-3">Statut</th>
              <th className="px-2 py-3">Type</th>
              <th className="px-2 py-3">Prix</th>
              <th className="px-2 py-3">Stock</th>
            </tr>
          </thead>
          <tbody>
            {products.map((product) => (
              <tr key={product.id} className="border-b border-line last:border-0 hover:bg-bone/50">
                <td className="px-4 py-3">
                  <input type="checkbox" name="productIds" value={product.id} className="accent-ink" />
                </td>
                <td className="px-2 py-3">
                  <Link href={`/admin/products/${product.id}`} className="flex items-center gap-3">
                    <div className="relative h-10 w-9 overflow-hidden rounded bg-bone">
                      {product.imageUrl && <Image src={product.imageUrl} alt="" fill className="object-cover" />}
                    </div>
                    <span className="font-medium hover:underline">{product.name}</span>
                  </Link>
                </td>
                <td className="px-2 py-3">
                  <Badge variant={STATUS_VARIANT[product.status] ?? "subtle"}>{product.status}</Badge>
                </td>
                <td className="px-2 py-3 capitalize text-muted">{product.kind}</td>
                <td className="px-2 py-3">
                  {product.priceFromCents > 0 ? (
                    formatMoney(product.priceFromCents)
                  ) : (
                    <Badge variant="danger">Prix manquant</Badge>
                  )}
                </td>
                <td className="px-2 py-3">
                  <span className={product.totalStock <= 5 ? "font-semibold text-danger" : ""}>{product.totalStock}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </form>
    </div>
  );
}
