import Link from "next/link";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Boxes,
  PackageCheck,
  Plus,
  ShoppingBag,
  Users,
  Wallet,
} from "lucide-react";
import { OrderStatusBadge } from "@/components/admin/status-badge";
import { RevenueChart } from "@/components/admin/revenue-chart";
import { Sparkline } from "@/components/admin/sparkline";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";
import { getDashboardStats, type DashboardRange } from "@/modules/admin/dashboard/queries";
import { requirePermission } from "@/lib/auth/rbac";

const RANGES: { value: DashboardRange; label: string }[] = [
  { value: 7, label: "7 j" },
  { value: 30, label: "30 j" },
  { value: 90, label: "90 j" },
];

const CARD = "rounded-3xl border border-black/[0.06] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04),0_12px_32px_-16px_rgba(0,0,0,0.10)]";

function daysSince(iso: string) {
  return Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
}

function ageLabel(age: number) {
  return age <= 0 ? "Aujourd'hui" : age === 1 ? "Hier" : `Il y a ${age} j`;
}

function parseRange(raw: string | undefined): DashboardRange {
  return raw === "7" ? 7 : raw === "90" ? 90 : 30;
}

function Delta({ current, previous, dark }: { current: number; previous: number; dark?: boolean }) {
  if (previous === 0) {
    return <span className={cn("text-xs", dark ? "text-white/50" : "text-muted")}>{current > 0 ? "Nouveau" : "—"}</span>;
  }
  const pct = Math.round(((current - previous) / previous) * 100);
  const up = pct >= 0;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-bold",
        up ? (dark ? "bg-emerald-400/15 text-emerald-300" : "bg-emerald-50 text-emerald-700") : dark ? "bg-red-400/15 text-red-300" : "bg-red-50 text-red-700"
      )}
    >
      <Icon size={13} strokeWidth={2.5} />
      {Math.abs(pct)}%
    </span>
  );
}

function CardHeader({ title, subtitle, href, hrefLabel = "Tout voir" }: { title: string; subtitle?: string; href?: string; hrefLabel?: string }) {
  return (
    <div className="mb-5 flex items-start justify-between gap-3">
      <div>
        <h2 className="admin-num text-lg font-bold leading-tight">{title}</h2>
        {subtitle && <p className="mt-0.5 text-xs text-muted">{subtitle}</p>}
      </div>
      {href && (
        <Link href={href} className="inline-flex shrink-0 items-center gap-1 rounded-full bg-bone px-3 py-1.5 text-xs font-semibold transition-colors hover:bg-ink hover:text-paper">
          {hrefLabel} <ArrowRight size={12} />
        </Link>
      )}
    </div>
  );
}

function Initial({ value }: { value: string }) {
  return (
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-bone text-sm font-bold uppercase text-ink/70">
      {value.charAt(0)}
    </span>
  );
}

/** Apparition échelonnée au chargement. */
const reveal = (i: number) => ({ animationDelay: `${i * 70}ms` });

export default async function AdminDashboardPage({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  const admin = await requirePermission("orders:read");
  const days = parseRange((await searchParams).range);
  const stats = await getDashboardStats(days);

  const firstName = (admin.fullName ?? "").split(" ")[0];
  const today = new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
  const rangeLabel = `${days} derniers jours`;
  const maxProduct = Math.max(...stats.topProducts.map((p) => p.revenueCents), 1);

  return (
    <div className="mx-auto max-w-7xl">
      {/* En-tête */}
      <div className="animate-fade-up mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-muted first-letter:uppercase">{today}</p>
          <h1 className="admin-num mt-1 text-3xl font-extrabold md:text-4xl">
            Bonjour{firstName ? `, ${firstName}` : ""} <span aria-hidden>👋</span>
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex rounded-full bg-white p-1 shadow-sm ring-1 ring-black/[0.06]">
            {RANGES.map((r) => (
              <Link
                key={r.value}
                href={r.value === 30 ? "/admin" : `/admin?range=${r.value}`}
                className={cn(
                  "rounded-full px-4 py-1.5 text-xs font-bold transition-colors",
                  r.value === days ? "bg-ink text-paper" : "text-ink/60 hover:text-ink"
                )}
              >
                {r.label}
              </Link>
            ))}
          </div>
          <Link href="/admin/products/new" className="hidden items-center gap-1.5 rounded-full bg-accent px-4 py-2.5 text-xs font-bold text-ink transition-transform hover:scale-[1.03] sm:inline-flex">
            <Plus size={14} strokeWidth={3} /> Nouveau produit
          </Link>
        </div>
      </div>

      {/* À traiter */}
      {(stats.ordersToShipCount > 0 || stats.lowStockCount > 0) && (
        <div className="animate-fade-up mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2" style={reveal(1)}>
          {stats.ordersToShipCount > 0 && (
            <Link href="/admin/orders?fulfillment=unfulfilled" className="group flex items-center gap-4 rounded-2xl bg-accent px-5 py-4 text-ink transition-transform hover:-translate-y-0.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-ink text-accent"><PackageCheck size={19} /></span>
              <span className="flex-1">
                <span className="admin-num block text-lg font-extrabold leading-tight">{stats.ordersToShipCount} à expédier</span>
                <span className="text-xs font-medium text-ink/65">Commandes payées en attente de préparation</span>
              </span>
              <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />
            </Link>
          )}
          {stats.lowStockCount > 0 && (
            <Link href="/admin/inventory?filter=low" className="group flex items-center gap-4 rounded-2xl bg-white px-5 py-4 ring-1 ring-black/[0.06] transition-transform hover:-translate-y-0.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-red-600"><Boxes size={19} /></span>
              <span className="flex-1">
                <span className="admin-num block text-lg font-extrabold leading-tight">{stats.lowStockCount} en stock faible</span>
                <span className="text-xs font-medium text-muted">Variantes avec 5 unités ou moins</span>
              </span>
              <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />
            </Link>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Hero CA */}
        <section className="animate-fade-up relative overflow-hidden rounded-3xl bg-[#0b0b0b] p-6 text-white shadow-[0_24px_48px_-24px_rgba(0,0,0,0.5)] ring-1 ring-white/10 md:p-8 lg:col-span-2" style={reveal(2)}>
          <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-accent/15 blur-3xl" />
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.07] mix-blend-overlay"
            style={{ backgroundImage: "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")" }}
          />
          <div className="relative">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-white/50">
                  <Wallet size={14} /> Chiffre d&apos;affaires
                </p>
                <p className="admin-num mt-3 text-5xl font-extrabold md:text-6xl">{formatMoney(stats.revenueCents)}</p>
                <div className="mt-3 flex items-center gap-2 text-xs text-white/50">
                  <Delta current={stats.revenueCents} previous={stats.revenuePrevCents} dark />
                  <span>vs {days} j précédents · {formatMoney(stats.revenuePrevCents)}</span>
                </div>
              </div>
              <span className="hidden whitespace-nowrap rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold text-white/70 sm:block">{rangeLabel}</span>
            </div>
            <div className="mt-8">
              <RevenueChart data={stats.daily} />
            </div>
          </div>
        </section>

        {/* KPIs */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3 lg:grid-cols-1">
          <section className={cn(CARD, "animate-fade-up p-5")} style={reveal(3)}>
            <div className="flex items-center justify-between">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-bone"><ShoppingBag size={17} /></span>
              <Delta current={stats.ordersCount} previous={stats.ordersPrevCount} />
            </div>
            <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-muted">Commandes</p>
            <div className="flex items-end justify-between gap-3">
              <p className="admin-num text-4xl font-extrabold">{stats.ordersCount}</p>
              <Sparkline values={stats.daily.map((d) => d.orders)} className="mb-1.5 h-8 w-24 text-accent" />
            </div>
          </section>
          <section className={cn(CARD, "animate-fade-up p-5")} style={reveal(4)}>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-bone"><Wallet size={17} /></span>
            <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-muted">Panier moyen</p>
            <p className="admin-num text-4xl font-extrabold">{stats.ordersCount ? formatMoney(stats.averageBasketCents) : "—"}</p>
          </section>
          <Link href="/admin/customers" className={cn(CARD, "animate-fade-up group p-5 transition-transform hover:-translate-y-0.5")} style={reveal(5)}>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-bone"><Users size={17} /></span>
            <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-muted">Clients</p>
            <p className="admin-num text-4xl font-extrabold">{stats.customersCount}</p>
          </Link>
        </div>

        {/* À expédier */}
        <section className={cn(CARD, "animate-fade-up p-6 lg:col-span-2")} style={reveal(6)}>
          <CardHeader title="À expédier" subtitle="Les plus anciennes d'abord" href="/admin/orders?fulfillment=unfulfilled" />
          {stats.ordersToShip.length === 0 ? (
            <p className="rounded-2xl bg-bone px-4 py-8 text-center text-sm text-muted">Tout est parti 🎉 Rien à expédier pour le moment.</p>
          ) : (
            <ul className="flex flex-col gap-1">
              {stats.ordersToShip.map((order) => {
                const address = order.shipping_address as Record<string, string> | null;
                const age = daysSince(order.created_at);
                const late = age >= 2;
                return (
                  <li key={order.id}>
                    <Link href={`/admin/orders/${order.id}`} className="flex items-center gap-3 rounded-2xl px-2 py-2.5 transition-colors hover:bg-bone">
                      <Initial value={order.email} />
                      <div className="min-w-0 flex-1">
                        <p className="whitespace-nowrap text-sm font-bold">{order.order_number}</p>
                        <p className="truncate text-xs text-muted">{address?.city ?? order.email}</p>
                      </div>
                      <span className={cn("rounded-full px-2.5 py-1 text-[11px] font-bold", late ? "bg-red-50 text-red-700" : "bg-bone text-ink/60")}>
                        {late && <AlertTriangle size={11} className="mr-1 inline -translate-y-px" />}
                        {ageLabel(age)}
                      </span>
                      <span className="admin-num w-20 text-right text-sm font-bold">{formatMoney(order.total_cents)}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Meilleures ventes */}
        <section className={cn(CARD, "animate-fade-up p-6")} style={reveal(7)}>
          <CardHeader title="Meilleures ventes" subtitle={rangeLabel} />
          {stats.topProducts.length === 0 ? (
            <p className="rounded-2xl bg-bone px-4 py-8 text-center text-sm text-muted">Pas encore de ventes.</p>
          ) : (
            <ol className="flex flex-col gap-4">
              {stats.topProducts.map((p, i) => (
                <li key={p.name}>
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="min-w-0 truncate font-semibold">
                      <span className="mr-2 text-xs text-muted">{i + 1}</span>
                      {p.name}
                    </span>
                    <span className="admin-num shrink-0 font-bold">{formatMoney(p.revenueCents)}</span>
                  </div>
                  <div className="mt-1.5 flex items-center gap-2">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-bone">
                      <div className={cn("h-full rounded-full", i === 0 ? "bg-accent" : "bg-ink")} style={{ width: `${(p.revenueCents / maxProduct) * 100}%` }} />
                    </div>
                    <span className="text-[11px] text-muted">{p.units} u.</span>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>

        {/* Dernières commandes */}
        <section className={cn(CARD, "animate-fade-up p-6 lg:col-span-2")} style={reveal(8)}>
          <CardHeader title="Dernières commandes" href="/admin/orders" />
          {stats.recentOrders.length === 0 ? (
            <p className="rounded-2xl bg-bone px-4 py-8 text-center text-sm text-muted">Aucune commande pour le moment.</p>
          ) : (
            <ul className="flex flex-col gap-1">
              {stats.recentOrders.map((o) => {
                return (
                  <li key={o.id}>
                    <Link href={`/admin/orders/${o.id}`} className="flex items-center gap-3 rounded-2xl px-2 py-2.5 transition-colors hover:bg-bone">
                      <Initial value={o.email} />
                      <div className="min-w-0 flex-1">
                        <p className="whitespace-nowrap text-sm font-bold">{o.order_number}</p>
                        <p className="truncate text-xs text-muted">{o.email} · {ageLabel(daysSince(o.created_at))}</p>
                      </div>
                      <OrderStatusBadge status={o.status} />
                      <span className="admin-num w-20 text-right text-sm font-bold">{formatMoney(o.total_cents)}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Précommandes */}
        <section className={cn(CARD, "animate-fade-up p-6")} style={reveal(9)}>
          <CardHeader title="Précommandes" subtitle="Progression vers l'objectif" href="/admin/preorders" hrefLabel="Gérer" />
          {stats.activePreorders.length === 0 ? (
            <p className="rounded-2xl bg-bone px-4 py-8 text-center text-sm text-muted">Aucune précommande active.</p>
          ) : (
            <div className="flex flex-col gap-5">
              {stats.activePreorders.map((p) => {
                const pct = p.goal_units > 0 ? Math.min(100, Math.round((p.reserved_units / p.goal_units) * 100)) : 0;
                return (
                  <div key={p.id}>
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="truncate text-sm font-semibold">{p.name}</span>
                      <span className="admin-num text-2xl font-extrabold">{pct}%</span>
                    </div>
                    <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-bone">
                      <div className="h-full rounded-full bg-gradient-to-r from-accent to-amber-400" style={{ width: `${pct}%` }} />
                    </div>
                    <p className="mt-1.5 text-xs text-muted">{p.reserved_units} / {p.goal_units} unités réservées</p>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
