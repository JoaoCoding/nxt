import Link from "next/link";
import { AlertTriangle, ArrowDownRight, ArrowRight, ArrowUpRight, Boxes, PackageCheck } from "lucide-react";
import { AdminPageHeader } from "@/components/admin/page-header";
import { RevenueChart } from "@/components/admin/revenue-chart";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";
import { getDashboardStats } from "@/modules/admin/dashboard/queries";
import { requirePermission } from "@/lib/auth/rbac";

function daysSince(iso: string) {
  return Math.floor((Date.now() - new Date(iso).getTime()) / (1000 * 60 * 60 * 24));
}

function ageLabel(age: number) {
  return age <= 0 ? "Aujourd'hui" : age === 1 ? "Hier" : `Il y a ${age} j`;
}

function Delta({ current, previous }: { current: number; previous: number }) {
  if (previous === 0) return <span className="text-xs text-muted">{current > 0 ? "Nouveau" : "—"}</span>;
  const pct = Math.round(((current - previous) / previous) * 100);
  const up = pct >= 0;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <span className={cn("inline-flex items-center gap-0.5 text-xs font-semibold", up ? "text-success" : "text-danger")}>
      <Icon size={13} />
      {Math.abs(pct)}% <span className="font-normal text-muted">vs 30 j préc.</span>
    </span>
  );
}

function Card({ title, subtitle, href, hrefLabel = "Tout voir", children, className }: {
  title: string; subtitle?: string; href?: string; hrefLabel?: string; children: React.ReactNode; className?: string;
}) {
  return (
    <section className={cn("border border-line bg-paper p-5 md:p-6", className)}>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="nxt-display text-base md:text-lg">{title}</h2>
          {subtitle && <p className="mt-0.5 text-xs text-muted">{subtitle}</p>}
        </div>
        {href && (
          <Link href={href} className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold uppercase hover:underline">
            {hrefLabel} <ArrowRight size={12} />
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

const STATUS_LABELS: Record<string, string> = {
  pending: "En attente", paid: "Payée", processing: "En préparation", shipped: "Expédiée",
  delivered: "Livrée", cancelled: "Annulée", refunded: "Remboursée",
};

export default async function AdminDashboardPage() {
  await requirePermission("orders:read");
  const stats = await getDashboardStats();

  const alerts = [
    stats.ordersToShipCount > 0 && {
      icon: PackageCheck,
      text: `${stats.ordersToShipCount} commande${stats.ordersToShipCount > 1 ? "s" : ""} à expédier`,
      href: "/admin/orders?fulfillment=unfulfilled",
    },
    stats.lowStockCount > 0 && {
      icon: Boxes,
      text: `${stats.lowStockCount} variante${stats.lowStockCount > 1 ? "s" : ""} en stock faible (≤5)`,
      href: "/admin/inventory?filter=low",
    },
  ].filter(Boolean) as { icon: typeof AlertTriangle; text: string; href: string }[];

  return (
    <div className="mx-auto max-w-7xl">
      <AdminPageHeader title="Dashboard" description="Vue d'ensemble de l'activité NXT." />

      {/* À faire maintenant */}
      <div className="mb-6">
        {alerts.length === 0 ? (
          <p className="border border-line bg-paper px-5 py-4 text-sm text-muted">Tout est à jour : rien à traiter pour le moment.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {alerts.map((a) => (
              <Link key={a.href} href={a.href} className="group flex items-center gap-3 bg-ink px-5 py-4 text-paper transition-colors hover:bg-ink-soft">
                <a.icon size={18} className="text-accent" />
                <span className="flex-1 text-sm font-semibold">{a.text}</span>
                <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" />
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* KPIs */}
      <div className="mb-6 grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
        <div className="col-span-2 border border-line bg-paper p-5 xl:col-span-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">Chiffre d&apos;affaires · 30 j</p>
          <p className="mt-2 nxt-display text-3xl">{formatMoney(stats.revenue30dCents)}</p>
          <div className="mt-1"><Delta current={stats.revenue30dCents} previous={stats.revenuePrev30dCents} /></div>
        </div>
        <div className="border border-line bg-paper p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">Commandes</p>
          <p className="mt-2 nxt-display text-3xl">{stats.orders30dCount}</p>
          <div className="mt-1"><Delta current={stats.orders30dCount} previous={stats.ordersPrev30dCount} /></div>
        </div>
        <div className="border border-line bg-paper p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">Panier moyen</p>
          <p className="mt-2 nxt-display text-3xl">{stats.orders30dCount ? formatMoney(stats.averageBasketCents) : "—"}</p>
          <p className="mt-1 text-xs text-muted">sur 30 jours</p>
        </div>
        <Link href="/admin/customers" className="col-span-2 border border-line bg-paper p-5 transition-shadow hover:shadow-sm xl:col-span-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">Clients</p>
          <p className="mt-2 nxt-display text-3xl">{stats.customersCount}</p>
          <p className="mt-1 text-xs text-muted">au total</p>
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="Ventes des 30 derniers jours" subtitle="Chiffre d'affaires par jour" className="lg:col-span-2">
          <RevenueChart data={stats.daily} />
        </Card>

        <Card title="Meilleures ventes" subtitle="30 derniers jours">
          {stats.topProducts.length === 0 ? (
            <p className="py-6 text-sm text-muted">Pas encore de ventes.</p>
          ) : (
            <ol className="flex flex-col gap-3">
              {stats.topProducts.map((p, i) => (
                <li key={p.name} className="flex items-center gap-3 text-sm">
                  <span className="w-4 text-xs font-semibold text-muted">{i + 1}</span>
                  <span className="min-w-0 flex-1 truncate font-medium">{p.name}</span>
                  <span className="text-xs text-muted">{p.units} u.</span>
                  <span className="w-20 text-right font-semibold">{formatMoney(p.revenueCents)}</span>
                </li>
              ))}
            </ol>
          )}
        </Card>

        <Card title="À expédier" subtitle="Payées, pas encore préparées — les plus anciennes d'abord" href="/admin/orders?fulfillment=unfulfilled" className="lg:col-span-2">
          {stats.ordersToShip.length === 0 ? (
            <p className="py-6 text-sm text-muted">Rien à expédier pour le moment.</p>
          ) : (
            <ul className="divide-y divide-line">
              {stats.ordersToShip.map((order) => {
                const address = order.shipping_address as Record<string, string> | null;
                const age = daysSince(order.created_at);
                return (
                  <li key={order.id}>
                    <Link href={`/admin/orders/${order.id}`} className="flex items-center gap-3 py-3 hover:bg-bone/60 sm:-mx-2 sm:px-2">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold">{order.order_number}</p>
                        <p className="truncate text-xs text-muted">{address?.city ?? order.email}</p>
                      </div>
                      <span className={cn("text-xs", age >= 2 ? "font-semibold text-danger" : "text-muted")}>{ageLabel(age)}</span>
                      <span className="w-20 text-right text-sm font-semibold">{formatMoney(order.total_cents)}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card title="Précommandes actives" href="/admin/preorders" hrefLabel="Gérer">
          <div className="flex flex-col gap-4">
            {stats.activePreorders.length === 0 && <p className="text-sm text-muted">Aucune précommande active.</p>}
            {stats.activePreorders.map((p) => {
              const pct = p.goal_units > 0 ? Math.min(100, Math.round((p.reserved_units / p.goal_units) * 100)) : 0;
              return (
                <div key={p.id}>
                  <div className="flex justify-between gap-2 text-sm font-medium">
                    <span className="truncate">{p.name}</span>
                    <span className="shrink-0">{p.reserved_units}/{p.goal_units}</span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden bg-mist">
                    <div className="h-full bg-ink" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        <Card title="Dernières commandes" href="/admin/orders" className="lg:col-span-3">
          {stats.recentOrders.length === 0 ? (
            <p className="py-6 text-sm text-muted">Aucune commande.</p>
          ) : (
            <ul className="divide-y divide-line">
              {stats.recentOrders.map((o) => (
                <li key={o.id}>
                  <Link href={`/admin/orders/${o.id}`} className="flex items-center gap-3 py-3 hover:bg-bone/60 sm:-mx-2 sm:px-2">
                    <span className="w-28 shrink-0 text-sm font-semibold">{o.order_number}</span>
                    <span className="hidden min-w-0 flex-1 truncate text-sm text-muted sm:block">{o.email}</span>
                    <span className="ml-auto bg-bone px-2 py-0.5 text-[11px] font-semibold uppercase text-ink/70 sm:ml-0">
                      {STATUS_LABELS[o.status] ?? o.status}
                    </span>
                    <span className="hidden w-24 text-right text-xs text-muted md:block">{ageLabel(daysSince(o.created_at))}</span>
                    <span className="w-20 text-right text-sm font-semibold">{formatMoney(o.total_cents)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
