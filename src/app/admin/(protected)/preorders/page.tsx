import { AdminPageHeader } from "@/components/admin/page-header";
import { ButtonLink } from "@/components/ui/button";
import { Select } from "@/components/ui/input";
import { requirePermission } from "@/lib/auth/rbac";
import { createServiceClient } from "@/lib/supabase/server";
import { deletePreorderAction, updatePreorderStatusAction } from "@/modules/admin/preorders/actions";

export default async function AdminPreordersPage() {
  await requirePermission("preorders:read");
  const db = createServiceClient();
  const { data: preordersRaw } = await db.from("preorders").select("*, products(name)").order("created_at", { ascending: false });
  const preorders = preordersRaw as unknown as
    | ({
        id: string;
        name: string;
        goal_units: number;
        max_units: number | null;
        reserved_units: number;
        status: string;
        products: { name: string } | { name: string }[] | null;
      } & Record<string, unknown>)[]
    | null;

  return (
    <div>
      <AdminPageHeader title="Précommandes" actions={<ButtonLink href="/admin/preorders/new">Nouvelle précommande</ButtonLink>} />

      <div className="flex flex-col gap-4">
        {(preorders ?? []).map((p) => {
          const product = Array.isArray(p.products) ? p.products[0] : p.products;
          const pct = Math.min(100, Math.round((p.reserved_units / p.goal_units) * 100));
          return (
            <div key={p.id} className="rounded-2xl border border-line bg-paper p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-display text-lg font-bold">{p.name}</p>
                  <p className="text-sm text-muted">{product?.name}</p>
                </div>
                <div className="flex items-center gap-2">
                  <form action={updatePreorderStatusAction} className="flex items-center gap-2">
                    <input type="hidden" name="id" value={p.id} />
                    <Select name="status" defaultValue={p.status} className="h-9 w-auto text-xs">
                      <option value="scheduled">Programmée</option>
                      <option value="active">Active</option>
                      <option value="goal_reached">Objectif atteint</option>
                      <option value="production">En production</option>
                      <option value="fulfilled">Livrée</option>
                      <option value="cancelled">Annulée</option>
                    </Select>
                    <button type="submit" className="text-xs font-semibold uppercase text-muted hover:text-ink">
                      Mettre à jour
                    </button>
                  </form>
                  <form action={deletePreorderAction}>
                    <input type="hidden" name="id" value={p.id} />
                    <button type="submit" className="text-xs font-semibold uppercase text-muted hover:text-danger">
                      Suppr.
                    </button>
                  </form>
                </div>
              </div>
              <div className="mt-4">
                <div className="flex justify-between text-sm font-medium">
                  <span>
                    {p.reserved_units} / {p.goal_units}
                    {p.max_units ? ` (max ${p.max_units})` : ""}
                  </span>
                  <span className="capitalize text-muted">{p.status}</span>
                </div>
                <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-mist">
                  <div className="h-full rounded-full bg-volt" style={{ width: `${pct}%` }} />
                </div>
              </div>
            </div>
          );
        })}
        {(preorders ?? []).length === 0 && <p className="text-sm text-muted">Aucune précommande.</p>}
      </div>
    </div>
  );
}
