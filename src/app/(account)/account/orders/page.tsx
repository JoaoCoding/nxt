import Link from "next/link";
import { createSessionClient } from "@/lib/supabase/server";
import { formatMoney } from "@/lib/money";
import { Badge } from "@/components/ui/badge";
import { getOrdersForCustomer } from "@/modules/orders/queries";

const STATUS_LABEL: Record<string, string> = {
  pending: "En attente",
  paid: "Payée",
  processing: "En préparation",
  shipped: "Expédiée",
  delivered: "Livrée",
  cancelled: "Annulée",
  refunded: "Remboursée",
  partially_refunded: "Partiellement remboursée",
};

export default async function OrdersPage() {
  const session = await createSessionClient();
  const {
    data: { user },
  } = await session.auth.getUser();
  const orders = await getOrdersForCustomer(user!.id);

  return (
    <div>
      <h1 className="mb-8 font-display text-3xl font-black tracking-tight">Mes commandes</h1>
      {orders.length === 0 ? (
        <p className="text-sm text-muted">Aucune commande pour le moment.</p>
      ) : (
        <div className="flex flex-col gap-3">
          {orders.map((order) => (
            <Link
              key={order.id}
              href={`/account/orders/${order.order_number}`}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line px-5 py-4 hover:border-ink"
            >
              <div>
                <p className="font-semibold">{order.order_number}</p>
                <p className="text-xs text-muted">{new Date(order.created_at).toLocaleDateString("fr-FR")}</p>
              </div>
              <Badge variant={order.status === "delivered" ? "success" : order.status === "cancelled" ? "danger" : "outline"}>
                {STATUS_LABEL[order.status] ?? order.status}
              </Badge>
              <span className="font-semibold">{formatMoney(order.total_cents)}</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
