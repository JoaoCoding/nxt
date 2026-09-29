import Link from "next/link";
import { AdminPageHeader } from "@/components/admin/page-header";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { formatMoney } from "@/lib/money";
import { requirePermission } from "@/lib/auth/rbac";
import { createServiceClient } from "@/lib/supabase/server";
import { deleteDiscountAction, toggleDiscountActiveAction } from "@/modules/admin/promotions/actions";
import { getAutoDiscountsMap } from "@/modules/admin/promotions/auto";

const SCOPE_LABEL: Record<string, string> = {
  all: "Toute la boutique",
  products: "Article(s) spécifique(s)",
  collections: "Collection",
};

export default async function AdminPromotionsPage({
  searchParams,
}: {
  searchParams: Promise<{ origin?: string }>;
}) {
  await requirePermission("promotions:read");
  const { origin } = await searchParams;
  const db = createServiceClient();

  const [{ data: discounts }, autoMap, { data: productLinksRaw }, { data: collectionLinksRaw }] = await Promise.all([
    db.from("discounts").select("*").order("created_at", { ascending: false }),
    getAutoDiscountsMap(),
    db.from("discount_products").select("discount_id, products(name)"),
    db.from("discount_collections").select("discount_id, collections(name)"),
  ]);

  // Relations imbriquées PostgREST : parfois un objet, parfois un tableau selon le nombre de lignes liées.
  const productLinks = productLinksRaw as unknown as { discount_id: string; products: { name: string } | { name: string }[] | null }[] | null;
  const collectionLinks = collectionLinksRaw as unknown as
    | { discount_id: string; collections: { name: string } | { name: string }[] | null }[]
    | null;

  const scopeNames = new Map<string, string[]>();
  for (const link of productLinks ?? []) {
    const names = (Array.isArray(link.products) ? link.products : link.products ? [link.products] : []).map((p) => p.name);
    scopeNames.set(link.discount_id, [...(scopeNames.get(link.discount_id) ?? []), ...names]);
  }
  for (const link of collectionLinks ?? []) {
    const names = (Array.isArray(link.collections) ? link.collections : link.collections ? [link.collections] : []).map((c) => c.name);
    scopeNames.set(link.discount_id, [...(scopeNames.get(link.discount_id) ?? []), ...names]);
  }

  const filtered = (discounts ?? []).filter((d) => {
    if (origin === "auto") return Boolean(autoMap[d.id]);
    if (origin === "manual") return !autoMap[d.id];
    return true;
  });

  const tabs = [
    { key: undefined, label: "Tous" },
    { key: "manual", label: "Créés par moi" },
    { key: "auto", label: "Automatiques" },
  ] as const;

  return (
    <div>
      <AdminPageHeader title="Promotions" actions={<ButtonLink href="/admin/promotions/new">Nouveau code</ButtonLink>} />

      <div className="mb-6 flex flex-wrap items-center gap-3">
        {tabs.map((tab) => {
          const active = (origin ?? undefined) === tab.key;
          const href = tab.key ? `/admin/promotions?origin=${tab.key}` : "/admin/promotions";
          return (
            <Link
              key={tab.label}
              href={href}
              className={`border px-4 py-2 text-sm font-semibold ${active ? "border-ink bg-ink text-paper" : "border-line text-ink hover:border-ink"}`}
            >
              {tab.label}
            </Link>
          );
        })}
      </div>

      <div className="overflow-x-auto border border-line bg-paper">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-muted">
              <th className="px-4 py-3">Code</th>
              <th className="px-2 py-3">Origine</th>
              <th className="px-2 py-3">Type</th>
              <th className="px-2 py-3">Valeur</th>
              <th className="px-2 py-3">S&apos;applique à</th>
              <th className="px-2 py-3">Utilisations</th>
              <th className="px-2 py-3">Statut</th>
              <th className="px-2 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((d) => {
              const auto = autoMap[d.id];
              const names = scopeNames.get(d.id) ?? [];
              return (
                <tr key={d.id} className="border-b border-line last:border-0 align-top">
                  <td className="px-4 py-3 font-mono font-semibold">{d.code}</td>
                  <td className="px-2 py-3">
                    {auto ? (
                      <div>
                        <Badge variant="ink">Auto</Badge>
                        {auto.note && <p className="mt-1 max-w-[16ch] truncate text-xs text-muted" title={auto.note}>{auto.note}</p>}
                      </div>
                    ) : (
                      <span className="text-xs text-muted">Manuel</span>
                    )}
                  </td>
                  <td className="px-2 py-3 capitalize text-muted">{d.type.replace("_", " ")}</td>
                  <td className="px-2 py-3">
                    {d.type === "percentage" ? `${d.percentage}%` : d.type === "fixed" ? formatMoney(d.amount_cents ?? 0) : "—"}
                  </td>
                  <td className="px-2 py-3 text-muted">
                    <p>{SCOPE_LABEL[d.applies_to] ?? d.applies_to}</p>
                    {names.length > 0 && (
                      <p className="mt-0.5 max-w-[22ch] truncate text-xs" title={names.join(", ")}>
                        {names.join(", ")}
                      </p>
                    )}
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
              );
            })}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-muted">
                  Aucun code promo dans cette catégorie.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
