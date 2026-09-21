import { notFound } from "next/navigation";
import Link from "next/link";
import { AdminPageHeader } from "@/components/admin/page-header";
import { Badge } from "@/components/ui/badge";
import { formatMoney } from "@/lib/money";
import { requirePermission } from "@/lib/auth/rbac";
import { createServiceClient } from "@/lib/supabase/server";

export default async function AdminCustomerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePermission("customers:read");
  const { id } = await params;
  const db = createServiceClient();

  const { data: customer } = await db.from("customers").select("*").eq("id", id).maybeSingle();
  if (!customer) notFound();

  const [{ data: orders }, { data: addresses }] = await Promise.all([
    db.from("orders").select("id, order_number, status, total_cents, created_at").eq("customer_id", id).order("created_at", { ascending: false }),
    db.from("addresses").select("*").eq("customer_id", id),
  ]);

  const lifetimeValue = (orders ?? []).filter((o) => o.status !== "cancelled").reduce((sum, o) => sum + o.total_cents, 0);

  return (
    <div>
      <AdminPageHeader title={`${customer.first_name ?? ""} ${customer.last_name ?? ""}`} description={customer.email} />

      <div className="mb-8 grid grid-cols-3 gap-4">
        <div className="rounded-xl border border-line bg-paper p-5">
          <p className="text-xs uppercase text-muted">Valeur totale</p>
          <p className="mt-1 font-display text-xl font-black">{formatMoney(lifetimeValue)}</p>
        </div>
        <div className="rounded-xl border border-line bg-paper p-5">
          <p className="text-xs uppercase text-muted">Commandes</p>
          <p className="mt-1 font-display text-xl font-black">{orders?.length ?? 0}</p>
        </div>
        <div className="rounded-xl border border-line bg-paper p-5">
          <p className="text-xs uppercase text-muted">Client depuis</p>
          <p className="mt-1 font-display text-xl font-black">{new Date(customer.created_at).toLocaleDateString("fr-FR")}</p>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        <section className="rounded-2xl border border-line bg-paper p-6">
          <h2 className="mb-4 font-display text-lg font-bold uppercase tracking-tight">Commandes</h2>
          <div className="flex flex-col gap-2">
            {(orders ?? []).map((order) => (
              <Link
                key={order.id}
                href={`/admin/orders/${order.id}`}
                className="flex items-center justify-between rounded-lg border border-line px-4 py-2 text-sm hover:border-ink"
              >
                <span className="font-semibold">{order.order_number}</span>
                <Badge variant="outline">{order.status}</Badge>
                <span className="font-semibold">{formatMoney(order.total_cents)}</span>
              </Link>
            ))}
            {(orders ?? []).length === 0 && <p className="text-sm text-muted">Aucune commande.</p>}
          </div>
        </section>

        <aside className="rounded-2xl border border-line bg-paper p-6">
          <h2 className="mb-4 font-display text-lg font-bold uppercase tracking-tight">Adresses</h2>
          <div className="flex flex-col gap-3 text-sm">
            {(addresses ?? []).map((address) => (
              <div key={address.id} className="rounded-lg border border-line p-3">
                {address.full_name}
                <br />
                {address.line1}, {address.postal_code} {address.city}
              </div>
            ))}
            {(addresses ?? []).length === 0 && <p className="text-muted">Aucune adresse enregistrée.</p>}
          </div>
        </aside>
      </div>
    </div>
  );
}
