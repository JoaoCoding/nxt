import Link from "next/link";
import { createServiceClient, createSessionClient } from "@/lib/supabase/server";
import { formatMoney } from "@/lib/money";
import { getOrdersForCustomer } from "@/modules/orders/queries";
import { getLoyaltySummary } from "@/modules/loyalty/service";

export default async function AccountDashboardPage() {
  const session = await createSessionClient();
  const {
    data: { user },
  } = await session.auth.getUser();

  const db = createServiceClient();
  const { data: customer } = await db.from("customers").select("first_name, last_name, email").eq("id", user!.id).maybeSingle();
  const orders = await getOrdersForCustomer(user!.id);
  const { xp, tier } = await getLoyaltySummary(user!.id);

  return (
    <div>
      <h1 className="nxt-display text-3xl normal-case tracking-tight">
        Bonjour {customer?.first_name ?? ""}
      </h1>
      <p className="mt-1 text-sm text-muted">{customer?.email}</p>

      <Link href="/account/loyalty" className="mt-8 flex items-center justify-between border border-line p-6 hover:border-ink">
        <span className="nxt-display text-lg">Palier {tier.name}</span>
        <span className="nxt-display text-2xl">{xp} XP</span>
      </Link>

      <div className="mt-6 border border-line p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="nxt-display text-lg">Commandes récentes</h2>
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
                className="flex items-center justify-between border border-line px-4 py-3 text-sm hover:border-ink"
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
