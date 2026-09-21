import Link from "next/link";
import { AdminPageHeader } from "@/components/admin/page-header";
import { Badge } from "@/components/ui/badge";
import { formatMoney } from "@/lib/money";
import { getDashboardStats } from "@/modules/admin/dashboard/queries";
import { requirePermission } from "@/lib/auth/rbac";

const STATUS_VARIANT: Record<string, "outline" | "success" | "danger" | "subtle"> = {
  pending: "outline",
  paid: "success",
  processing: "outline",
  shipped: "outline",
  delivered: "success",
  cancelled: "danger",
  refunded: "danger",
};

export default async function AdminDashboardPage() {
  await requirePermission("orders:read");
  const stats = await getDashboardStats();

  const kpis = [
    { label: "CA (30 jours)", value: formatMoney(stats.revenue30dCents) },
    { label: "Commandes (30 jours)", value: stats.orders30dCount.toString() },
    { label: "Commandes en attente", value: stats.pendingOrdersCount.toString(), href: "/admin/orders?status=pending" },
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
            className="rounded-xl border border-line bg-paper p-5 transition-shadow hover:shadow-sm"
          >
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">{kpi.label}</p>
            <p className="mt-2 font-display text-2xl font-black">{kpi.value}</p>
          </Link>
        ))}
      </div>

      <div className="grid gap-8 lg:grid-cols-[2fr_1fr]">
        <div className="rounded-2xl border border-line bg-paper p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-lg font-bold uppercase tracking-tight">Commandes récentes</h2>
            <Link href="/admin/orders" className="text-xs font-semibold uppercase underline">
              Tout voir
            </Link>
          </div>
          <table className="w-full text-sm">
            <tbody>
              {stats.recentOrders.map((order) => (
                <tr key={order.id} className="border-b border-line last:border-0">
                  <td className="py-3">
                    <Link href={`/admin/orders/${order.id}`} className="font-semibold hover:underline">
                      {order.order_number}
                    </Link>
                  </td>
                  <td className="py-3 text-muted">{order.email}</td>
                  <td className="py-3">
                    <Badge variant={STATUS_VARIANT[order.status] ?? "subtle"}>{order.status}</Badge>
                  </td>
                  <td className="py-3 text-right font-semibold">{formatMoney(order.total_cents)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="rounded-2xl border border-line bg-paper p-6">
          <h2 className="mb-4 font-display text-lg font-bold uppercase tracking-tight">Précommandes actives</h2>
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
                  <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-mist">
                    <div className="h-full rounded-full bg-volt" style={{ width: `${pct}%` }} />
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
