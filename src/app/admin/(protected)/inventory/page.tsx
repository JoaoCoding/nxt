import { AdminPageHeader } from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { requirePermission } from "@/lib/auth/rbac";
import { createServiceClient } from "@/lib/supabase/server";
import { adjustInventoryAction } from "@/modules/admin/inventory/actions";

export default async function AdminInventoryPage({ searchParams }: { searchParams: Promise<{ q?: string; filter?: string }> }) {
  await requirePermission("inventory:read");
  const { q, filter } = await searchParams;
  const db = createServiceClient();

  let query = db
    .from("product_variants")
    .select("id, sku, title, available_stock, reserved_stock, products(name, slug)")
    .order("available_stock", { ascending: true });

  if (q) query = query.ilike("sku", `%${q}%`);
  if (filter === "low") query = query.lte("available_stock", 5);

  const { data: variantsRaw } = await query.limit(100);
  const variants = variantsRaw as unknown as
    | {
        id: string;
        sku: string;
        title: string | null;
        available_stock: number;
        reserved_stock: number;
        products: { name: string; slug: string } | { name: string; slug: string }[] | null;
      }[]
    | null;

  const { data: recentMovementsRaw } = await db
    .from("inventory_movements")
    .select("id, delta, reason, note, resulting_available, created_at, product_variants(sku)")
    .order("created_at", { ascending: false })
    .limit(20);
  const recentMovements = recentMovementsRaw as unknown as
    | {
        id: string;
        delta: number;
        reason: string;
        note: string | null;
        resulting_available: number;
        created_at: string;
        product_variants: { sku: string } | { sku: string }[] | null;
      }[]
    | null;

  return (
    <div>
      <AdminPageHeader title="Stock" description="Gérez les niveaux de stock et consultez l'historique des mouvements." />

      <form method="get" className="mb-6 flex flex-wrap gap-3">
        <Input name="q" placeholder="Rechercher par SKU…" defaultValue={q} className="max-w-xs" />
        <Select name="filter" defaultValue={filter ?? ""}>
          <option value="">Tout le stock</option>
          <option value="low">Stock faible (≤5)</option>
        </Select>
        <Button type="submit" variant="outline">
          Filtrer
        </Button>
      </form>

      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="overflow-x-auto rounded-2xl border border-line bg-paper">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-muted">
                <th className="px-4 py-3">Produit</th>
                <th className="px-2 py-3">SKU</th>
                <th className="px-2 py-3">Disponible</th>
                <th className="px-2 py-3">Réservé</th>
                <th className="px-2 py-3">Ajuster</th>
              </tr>
            </thead>
            <tbody>
              {(variants ?? []).map((variant) => {
                const product = Array.isArray(variant.products) ? variant.products[0] : variant.products;
                return (
                  <tr key={variant.id} className="border-b border-line last:border-0">
                    <td className="px-4 py-3">
                      {product?.name} {variant.title ? `— ${variant.title}` : ""}
                    </td>
                    <td className="px-2 py-3 text-muted">{variant.sku}</td>
                    <td className="px-2 py-3">
                      <span className={variant.available_stock <= 5 ? "font-semibold text-danger" : ""}>{variant.available_stock}</span>
                    </td>
                    <td className="px-2 py-3 text-muted">{variant.reserved_stock}</td>
                    <td className="px-2 py-3">
                      <form action={adjustInventoryAction} className="flex items-center gap-1">
                        <input type="hidden" name="variantId" value={variant.id} />
                        <Input name="delta" type="number" placeholder="+/-" className="h-8 w-20" required />
                        <Select name="reason" className="h-8 w-auto text-xs" defaultValue="restock">
                          <option value="restock">Réappro</option>
                          <option value="adjustment">Ajustement</option>
                          <option value="return">Retour</option>
                        </Select>
                        <Button type="submit" size="sm" variant="subtle">
                          OK
                        </Button>
                      </form>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <aside className="rounded-2xl border border-line bg-paper p-6">
          <h2 className="mb-4 font-display text-lg font-bold uppercase tracking-tight">Derniers mouvements</h2>
          <div className="flex flex-col gap-2 text-sm">
            {(recentMovements ?? []).map((m) => {
              const variant = Array.isArray(m.product_variants) ? m.product_variants[0] : m.product_variants;
              return (
                <div key={m.id} className="border-b border-line pb-2 last:border-0">
                  <div className="flex justify-between">
                    <span className="font-medium">{variant?.sku}</span>
                    <span className={m.delta >= 0 ? "text-success" : "text-danger"}>
                      {m.delta >= 0 ? "+" : ""}
                      {m.delta}
                    </span>
                  </div>
                  <p className="text-xs text-muted">
                    {m.reason} · {new Date(m.created_at).toLocaleString("fr-FR")}
                  </p>
                </div>
              );
            })}
          </div>
        </aside>
      </div>
    </div>
  );
}
