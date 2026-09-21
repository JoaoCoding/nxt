import { AdminPageHeader } from "@/components/admin/page-header";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { formatMoney } from "@/lib/money";
import { requirePermission } from "@/lib/auth/rbac";
import { createServiceClient } from "@/lib/supabase/server";
import { deleteDiscountAction, toggleDiscountActiveAction } from "@/modules/admin/promotions/actions";

export default async function AdminPromotionsPage() {
  await requirePermission("promotions:read");
  const db = createServiceClient();
  const { data: discounts } = await db.from("discounts").select("*").order("created_at", { ascending: false });

  return (
    <div>
      <AdminPageHeader title="Promotions" actions={<ButtonLink href="/admin/promotions/new">Nouveau code</ButtonLink>} />

      <div className="overflow-x-auto rounded-2xl border border-line bg-paper">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-muted">
              <th className="px-4 py-3">Code</th>
              <th className="px-2 py-3">Type</th>
              <th className="px-2 py-3">Valeur</th>
              <th className="px-2 py-3">Utilisations</th>
              <th className="px-2 py-3">Statut</th>
              <th className="px-2 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {(discounts ?? []).map((d) => (
              <tr key={d.id} className="border-b border-line last:border-0">
                <td className="px-4 py-3 font-mono font-semibold">{d.code}</td>
                <td className="px-2 py-3 capitalize text-muted">{d.type.replace("_", " ")}</td>
                <td className="px-2 py-3">
                  {d.type === "percentage" ? `${d.percentage}%` : d.type === "fixed" ? formatMoney(d.amount_cents ?? 0) : "—"}
                </td>
                <td className="px-2 py-3 text-muted">
                  {d.times_used}
                  {d.usage_limit ? ` / ${d.usage_limit}` : ""}
                </td>
                <td className="px-2 py-3">
                  <Badge variant={d.is_active ? "success" : "subtle"}>{d.is_active ? "Actif" : "Inactif"}</Badge>
                </td>
                <td className="px-2 py-3">
                  <div className="flex gap-2">
                    <form action={toggleDiscountActiveAction}>
                      <input type="hidden" name="id" value={d.id} />
                      <input type="hidden" name="isActive" value={String(d.is_active)} />
                      <button type="submit" className="text-xs font-semibold uppercase text-muted hover:text-ink">
                        {d.is_active ? "Désactiver" : "Activer"}
                      </button>
                    </form>
                    <form action={deleteDiscountAction}>
                      <input type="hidden" name="id" value={d.id} />
                      <button type="submit" className="text-xs font-semibold uppercase text-muted hover:text-danger">
                        Suppr.
                      </button>
                    </form>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
