import Link from "next/link";
import { AdminPageHeader } from "@/components/admin/page-header";
import { formatMoney } from "@/lib/money";
import { getDashboardStats } from "@/modules/admin/dashboard/queries";
import { requirePermission } from "@/lib/auth/rbac";

function daysSince(iso: string) {
  return Math.floor((Date.now() - new Date(iso).getTime()) / (1000 * 60 * 60 * 24));
}

export default async function AdminDashboardPage() {
  await requirePermission("orders:read");
  const stats = await getDashboardStats();

  const kpis = [
    { label: "CA (30 jours)", value: formatMoney(stats.revenue30dCents) },
    { label: "Commandes (30 jours)", value: stats.orders30dCount.toString() },
    { label: "À expédier", value: stats.ordersToShipCount.toString(), href: "/admin/orders?fulfillment=unfulfilled" },
    { label: "Stock faible (≤5)", value: stats.lowStockCount.toString(), href: "/admin/inventory?filter=low" },
    { label: "Clients", value: stats.customersCount.toString(), href: "/admin/customers" },
  ];

  return (
    <div>
      <AdminPageHeader title="Dashboard" description="Vue d'ensemble de l'activité NXT." />

      <div className="mb-10 grid grid-cols-2 gap-4 lg:grid-cols-5">
        {kpis.map((kpi) => (
          <Link
            key={kpi.label}
            href={kpi.href ?? "#"}
            className="border border-line bg-paper p-5 transition-shadow hover:shadow-sm"
          >
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">{kpi.label}</p>
            <p className="mt-2 nxt-display text-2xl">{kpi.value}</p>
          </Link>
        ))}
      </div>

      <div className="grid gap-8 lg:grid-cols-[2fr_1fr]">
        <div className="border border-line bg-paper p-6">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="nxt-display text-lg">Commandes à expédier</h2>
              <p className="text-xs text-muted">Payées, pas encore préparées — triées par ancienneté.</p>
            </div>
            <Link href="/admin/orders?fulfillment=unfulfilled" className="text-xs font-semibold uppercase underline">
              Tout voir
            </Link>
          </div>
          {stats.ordersToShip.length === 0 ? (
            <p className="py-6 text-sm text-muted">Rien à expédier pour le moment.</p>
          ) : (
            <table className="w-full text-sm">
              <tbody>
                {stats.ordersToShip.map((order) => {
                  const address = order.shipping_address as Record<string, string> | null;
                  const age = daysSince(order.created_at);
                  return (
                    <tr key={order.id} className="border-b border-line last:border-0">
                      <td className="py-3">
                        <Link href={`/admin/orders/${order.id}`} className="font-semibold hover:underline">
                          {order.order_number}
                        </Link>
                      </td>
                      <td className="py-3 text-muted">{address?.city ?? order.email}</td>
                      <td className="py-3 text-muted">
                        {age <= 0 ? "Aujourd'hui" : age === 1 ? "Depuis 1 jour" : `Depuis ${age} jours`}
                        {age >= 2 && <span className="ml-1.5 inline-block h-1.5 w-1.5 rounded-full bg-danger align-middle" />}
                      </td>
                      <td className="py-3 text-right font-semibold">{formatMoney(order.total_cents)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        <div className="border border-line bg-paper p-6">
          <h2 className="mb-4 nxt-display text-lg">Précommandes actives</h2>
          <div className="flex flex-col gap-4">
            {stats.activePreorders.length === 0 && <p className="text-sm text-muted">Aucune précommande active.</p>}
            {stats.activePreorders.map((p) => {
              const pct = Math.min(100, Math.round((p.reserved_units / p.goal_units) * 100));
              return (
                <div key={p.id}>
                  <div className="flex justify-between text-sm font-medium">
                    <span>{p.name}</span>
                    <span>
                      {p.reserved_units}/{p.goal_units}
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 w-full overflow-hidden bg-mist">
                    <div className="h-full bg-ink" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
