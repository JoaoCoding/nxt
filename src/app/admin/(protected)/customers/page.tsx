import Link from "next/link";
import { AdminPageHeader } from "@/components/admin/page-header";
import { Input } from "@/components/ui/input";
import { requirePermission } from "@/lib/auth/rbac";
import { createServiceClient } from "@/lib/supabase/server";

export default async function AdminCustomersPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requirePermission("customers:read");
  const { q } = await searchParams;
  const db = createServiceClient();

  let query = db.from("customers").select("id, email, first_name, last_name, created_at", { count: "exact" }).order("created_at", { ascending: false });
  if (q) query = query.ilike("email", `%${q}%`);
  const { data: customers, count } = await query.limit(50);

  return (
    <div>
      <AdminPageHeader title="Clients" description={`${count ?? 0} clients`} />
      <form method="get" className="mb-6 flex gap-3">
        <Input name="q" placeholder="Rechercher par email…" defaultValue={q} className="max-w-xs" />
      </form>
      <div className="overflow-x-auto rounded-2xl border border-line bg-paper">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-muted">
              <th className="px-4 py-3">Nom</th>
              <th className="px-2 py-3">Email</th>
              <th className="px-2 py-3">Inscrit le</th>
            </tr>
          </thead>
          <tbody>
            {(customers ?? []).map((customer) => (
              <tr key={customer.id} className="border-b border-line last:border-0 hover:bg-bone/50">
                <td className="px-4 py-3">
                  <Link href={`/admin/customers/${customer.id}`} className="font-semibold hover:underline">
                    {customer.first_name} {customer.last_name}
                  </Link>
                </td>
                <td className="px-2 py-3 text-muted">{customer.email}</td>
                <td className="px-2 py-3 text-muted">{new Date(customer.created_at).toLocaleDateString("fr-FR")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
