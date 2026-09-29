import "server-only";
import { createServiceClient } from "@/lib/supabase/server";

export async function getDashboardStats() {
  const db = createServiceClient();
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();

  const [
    { data: ordersToShip, count: ordersToShipCount },
    { data: revenueRows },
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
      .limit(8),
    db.from("orders").select("total_cents, status, created_at").gte("created_at", thirtyDaysAgo).in("status", ["paid", "processing", "shipped", "delivered"]),
    db.from("product_variants").select("id", { count: "exact", head: true }).lte("available_stock", 5).eq("is_active", true),
    db.from("customers").select("id", { count: "exact", head: true }),
    db.from("preorders").select("id, name, goal_units, reserved_units, status").in("status", ["active", "goal_reached"]),
  ]);

  const revenue30dCents = (revenueRows ?? []).reduce((sum, r) => sum + r.total_cents, 0);

  return {
    revenue30dCents,
    orders30dCount: (revenueRows ?? []).length,
    ordersToShip: ordersToShip ?? [],
    ordersToShipCount: ordersToShipCount ?? 0,
    lowStockCount: lowStockCount ?? 0,
    customersCount: customersCount ?? 0,
    activePreorders: preorders ?? [],
  };
}
