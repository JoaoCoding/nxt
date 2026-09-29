import "server-only";
import { createServiceClient } from "@/lib/supabase/server";
import type { OrderStatus } from "@/types/database";

export async function listAdminOrders(opts: { q?: string; status?: OrderStatus; toShip?: boolean; limit?: number; offset?: number }) {
  const db = createServiceClient();
  let query = db
    .from("orders")
    .select("id, order_number, email, status, payment_status, fulfillment_status, total_cents, created_at", { count: "exact" })
    .order("created_at", { ascending: false });

  if (opts.status) query = query.eq("status", opts.status);
  // À expédier : payée mais pas encore préparée/envoyée (cf. dashboard).
  if (opts.toShip) query = query.eq("payment_status", "paid").eq("fulfillment_status", "unfulfilled");
  if (opts.q) query = query.or(`order_number.ilike.%${opts.q}%,email.ilike.%${opts.q}%`);

  const limit = opts.limit ?? 40;
  const offset = opts.offset ?? 0;
  const { data, count } = await query.range(offset, offset + limit - 1);
  return { orders: data ?? [], total: count ?? 0 };
}

export async function getAdminOrderById(id: string) {
  const db = createServiceClient();
  const { data: order } = await db.from("orders").select("*").eq("id", id).maybeSingle();
  if (!order) return null;

  const [{ data: items }, { data: history }, { data: refunds }] = await Promise.all([
    db.from("order_items").select("*").eq("order_id", id),
    db.from("order_status_history").select("*").eq("order_id", id).order("created_at", { ascending: false }),
    db.from("refunds").select("*").eq("order_id", id).order("created_at", { ascending: false }),
  ]);

  return { order, items: items ?? [], history: history ?? [], refunds: refunds ?? [] };
}
