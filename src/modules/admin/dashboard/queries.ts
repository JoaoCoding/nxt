import "server-only";
import { createServiceClient } from "@/lib/supabase/server";

export async function getDashboardStats() {
  const db = createServiceClient();
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();

  const [
    { data: recentOrders, count: recentOrdersCount },
    { count: pendingOrdersCount },
    { data: revenueRows },
    { count: lowStockCount },
    { count: customersCount },
    { data: preorders },
  ] = await Promise.all([
    db
      .from("orders")
      .select("id, order_number, email, status, total_cents, created_at", { count: "exact" })
      .order("created_at", { ascending: false })
      .limit(8),
    db.from("orders").select("id", { count: "exact", head: true }).eq("status", "pending"),
    db.from("orders").select("total_cents, status, created_at").gte("created_at", thirtyDaysAgo).in("status", ["paid", "processing", "shipped", "delivered"]),
    db.from("product_variants").select("id", { count: "exact", head: true }).lte("available_stock", 5).eq("is_active", true),
    db.from("customers").select("id", { count: "exact", head: true }),
    db.from("preorders").select("id, name, goal_units, reserved_units, status").in("status", ["active", "goal_reached"]),
  ]);

  const revenue30dCents = (revenueRows ?? []).reduce((sum, r) => sum + r.total_cents, 0);

  return {
    revenue30dCents,
    orders30dCount: (revenueRows ?? []).length,
    recentOrders: recentOrders ?? [],
    recentOrdersCount: recentOrdersCount ?? 0,
    pendingOrdersCount: pendingOrdersCount ?? 0,
    lowStockCount: lowStockCount ?? 0,
    customersCount: customersCount ?? 0,
    activePreorders: preorders ?? [],
  };
}
