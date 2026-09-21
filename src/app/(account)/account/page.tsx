import Link from "next/link";
import { createServiceClient, createSessionClient } from "@/lib/supabase/server";
import { formatMoney } from "@/lib/money";
import { getOrdersForCustomer } from "@/modules/orders/queries";

export default async function AccountDashboardPage() {
  const session = await createSessionClient();
  const {
    data: { user },
  } = await session.auth.getUser();

  const db = createServiceClient();
  const { data: customer } = await db.from("customers").select("first_name, last_name, email").eq("id", user!.id).maybeSingle();
  const orders = await getOrdersForCustomer(user!.id);

  return (
    <div>
      <h1 className="font-display text-3xl font-black tracking-tight">
        Bonjour {customer?.first_name ?? ""}
      </h1>
      <p className="mt-1 text-sm text-muted">{customer?.email}</p>

      <div className="mt-8 rounded-2xl border border-line p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold uppercase tracking-tight">Commandes récentes</h2>
          <Link href="/account/orders" className="text-xs font-semibold uppercase underline">
            Tout voir
          </Link>
        </div>
        {orders.length === 0 ? (
          <p className="text-sm text-muted">Aucune commande pour le moment.</p>
        ) : (
          <div className="flex flex-col gap-3">
            {orders.slice(0, 5).map((order) => (
              <Link
                key={order.id}
                href={`/account/orders/${order.order_number}`}
                className="flex items-center justify-between rounded-lg border border-line px-4 py-3 text-sm hover:border-ink"
              >
                <span className="font-semibold">{order.order_number}</span>
                <span className="text-muted">{new Date(order.created_at).toLocaleDateString("fr-FR")}</span>
                <span className="font-semibold">{formatMoney(order.total_cents)}</span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
