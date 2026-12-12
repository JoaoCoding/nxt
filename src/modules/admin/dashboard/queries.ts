import "server-only";
import { createServiceClient } from "@/lib/supabase/server";
import type { OrderStatus } from "@/types/database";

const DAY = 24 * 60 * 60 * 1000;
const COUNTED_STATUSES: OrderStatus[] = ["paid", "processing", "shipped", "delivered"];

export type DailyPoint = { date: string; revenueCents: number; orders: number };

function dayKey(d: Date) {
  return d.toISOString().slice(0, 10);
}

export type DashboardRange = 7 | 30 | 90;

export async function getDashboardStats(days: DashboardRange = 30) {
  const db = createServiceClient();
  const now = Date.now();
  const sinceIso = new Date(now - 2 * days * DAY).toISOString();
  const periodStartMs = now - days * DAY;

  const [
    { data: ordersToShip, count: ordersToShipCount },
    { data: orderRows },
    { data: recentOrders },
    { count: lowStockCount },
    { count: customersCount },
    { data: preorders },
  ] = await Promise.all([
    // À expédier : payées mais pas encore préparées/envoyées. C'est le vrai
    // travail du jour — contrairement aux commandes "pending" (paiement pas
    // encore confirmé), qui n'appellent aucune action de la boutique.
    db
      .from("orders")
      .select("id, order_number, email, total_cents, shipping_address, created_at", { count: "exact" })
      .eq("payment_status", "paid")
      .eq("fulfillment_status", "unfulfilled")
      .order("created_at", { ascending: true })
      .limit(6),
    db.from("orders").select("id, total_cents, created_at").gte("created_at", sinceIso).in("status", COUNTED_STATUSES),
    db
      .from("orders")
      .select("id, order_number, email, total_cents, status, created_at")
      .order("created_at", { ascending: false })
      .limit(5),
    db.from("product_variants").select("id", { count: "exact", head: true }).lte("available_stock", 5).eq("is_active", true),
    db.from("customers").select("id", { count: "exact", head: true }),
    db.from("preorders").select("id, name, goal_units, reserved_units, status").in("status", ["active", "goal_reached"]),
  ]);

  const rows = orderRows ?? [];
  const current = rows.filter((r) => new Date(r.created_at).getTime() >= periodStartMs);
  const previous = rows.filter((r) => new Date(r.created_at).getTime() < periodStartMs);

  const revenueCents = current.reduce((s, r) => s + r.total_cents, 0);
  const revenuePrevCents = previous.reduce((s, r) => s + r.total_cents, 0);

  // Série journalière sur la période (jours sans vente = 0, pour une courbe honnête).
  const byDay = new Map<string, DailyPoint>();
  for (let i = days - 1; i >= 0; i--) {
    const key = dayKey(new Date(now - i * DAY));
    byDay.set(key, { date: key, revenueCents: 0, orders: 0 });
  }
  for (const r of current) {
    const point = byDay.get(dayKey(new Date(r.created_at)));
    if (point) {
      point.revenueCents += r.total_cents;
      point.orders += 1;
    }
  }

  // Meilleures ventes (période) — agrégées côté serveur à partir des lignes de commande.
  let topProducts: { name: string; units: number; revenueCents: number }[] = [];
  const currentIds = current.map((r) => r.id);
  if (currentIds.length > 0) {
    const { data: items } = await db
      .from("order_items")
      .select("product_name, quantity, total_cents")
      .in("order_id", currentIds);
    const agg = new Map<string, { name: string; units: number; revenueCents: number }>();
    for (const it of items ?? []) {
      const entry = agg.get(it.product_name) ?? { name: it.product_name, units: 0, revenueCents: 0 };
      entry.units += it.quantity;
      entry.revenueCents += it.total_cents;
      agg.set(it.product_name, entry);
    }
    topProducts = [...agg.values()].sort((a, b) => b.revenueCents - a.revenueCents).slice(0, 5);
  }

  return {
    days,
    revenueCents,
    revenuePrevCents,
    ordersCount: current.length,
    ordersPrevCount: previous.length,
    averageBasketCents: current.length ? Math.round(revenueCents / current.length) : 0,
    daily: [...byDay.values()],
    topProducts,
    recentOrders: recentOrders ?? [],
    ordersToShip: ordersToShip ?? [],
    ordersToShipCount: ordersToShipCount ?? 0,
    lowStockCount: lowStockCount ?? 0,
    customersCount: customersCount ?? 0,
    activePreorders: preorders ?? [],
  };
}
