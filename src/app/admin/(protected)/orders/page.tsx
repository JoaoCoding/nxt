import Link from "next/link";
import { AdminPageHeader } from "@/components/admin/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { formatMoney } from "@/lib/money";
import { requirePermission } from "@/lib/auth/rbac";
import { listAdminOrders } from "@/modules/admin/orders/queries";

const STATUS_VARIANT: Record<string, "outline" | "success" | "danger" | "subtle"> = {
  pending: "outline",
  paid: "success",
  processing: "outline",
  shipped: "outline",
  delivered: "success",
  cancelled: "danger",
  refunded: "danger",
  partially_refunded: "danger",
};

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; fulfillment?: string }>;
}) {
  await requirePermission("orders:read");
  const params = await searchParams;
  const toShip = params.fulfillment === "unfulfilled";
  const { orders, total } = await listAdminOrders({ q: params.q, status: toShip ? undefined : (params.status as never), toShip });

  return (
    <div>
      <AdminPageHeader title="Commandes" description={`${total} commande${total > 1 ? "s" : ""}${toShip ? " à expédier" : ""}`} />

      <div className="mb-6 flex flex-wrap items-center gap-3">
        <Link
          href="/admin/orders?fulfillment=unfulfilled"
          className={`border px-4 py-2 text-sm font-semibold ${toShip ? "border-ink bg-ink text-paper" : "border-line text-ink hover:border-ink"}`}
        >
          À expédier
        </Link>
        {toShip && (
          <Link href="/admin/orders" className="text-xs font-semibold uppercase text-muted underline hover:text-ink">
            Réinitialiser
          </Link>
        )}
      </div>

      <form method="get" className="mb-6 flex flex-wrap gap-3">
        <Input name="q" placeholder="N° commande ou email…" defaultValue={params.q} className="max-w-xs" />
        <Select name="status" defaultValue={toShip ? "" : (params.status ?? "")}>
          <option value="">Tous les statuts</option>
          <option value="pending">En attente</option>
          <option value="paid">Payée</option>
          <option value="processing">En préparation</option>
          <option value="shipped">Expédiée</option>
          <option value="delivered">Livrée</option>
          <option value="cancelled">Annulée</option>
          <option value="refunded">Remboursée</option>
        </Select>
        <Button type="submit" variant="outline">
          Filtrer
        </Button>
      </form>

      <div className="overflow-x-auto border border-line bg-paper">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-muted">
              <th className="px-4 py-3">Commande</th>
              <th className="px-2 py-3">Client</th>
              <th className="px-2 py-3">Statut</th>
              <th className="px-2 py-3">Date</th>
              <th className="px-2 py-3 text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order.id} className="border-b border-line last:border-0 hover:bg-bone/50">
                <td className="px-4 py-3">
                  <Link href={`/admin/orders/${order.id}`} className="font-semibold hover:underline">
                    {order.order_number}
                  </Link>
                </td>
                <td className="px-2 py-3 text-muted">{order.email}</td>
                <td className="px-2 py-3">
                  <Badge variant={STATUS_VARIANT[order.status] ?? "subtle"}>{order.status}</Badge>
                </td>
                <td className="px-2 py-3 text-muted">{new Date(order.created_at).toLocaleDateString("fr-FR")}</td>
                <td className="px-2 py-3 text-right font-semibold">{formatMoney(order.total_cents)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
