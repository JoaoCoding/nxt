import { AdminPageHeader } from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { requirePermission } from "@/lib/auth/rbac";
import { createServiceClient } from "@/lib/supabase/server";
import { createRedirectAction, deleteRedirectAction, upsertSeoMetaAction } from "@/modules/admin/seo/actions";

export default async function AdminSeoPage() {
  await requirePermission("seo:write");
  const db = createServiceClient();

  const [{ data: products }, { data: seoEntries }, { data: redirects }] = await Promise.all([
    db.from("products").select("id, name, slug").eq("status", "active").order("name"),
    db.from("seo_meta").select("*").order("updated_at", { ascending: false }).limit(30),
    db.from("redirects").select("*").order("created_at", { ascending: false }),
  ]);

  return (
    <div>
      <AdminPageHeader title="SEO" description="Gérez les métadonnées et les redirections sans toucher au code." />

      <div className="grid gap-8 lg:grid-cols-2">
        <section className="rounded-2xl border border-line bg-paper p-6">
          <h2 className="mb-4 font-display text-lg font-bold uppercase tracking-tight">Métadonnées produit</h2>
          <form action={upsertSeoMetaAction} className="flex flex-col gap-3">
            <input type="hidden" name="entityType" value="product" />
            <div>
              <Label htmlFor="entityId">Produit</Label>
              <Select id="entityId" name="entityId" required defaultValue="">
                <option value="" disabled>
                  Sélectionner un produit
                </option>
                {(products ?? []).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="title">Titre SEO</Label>
              <Input id="title" name="title" maxLength={160} />
            </div>
            <div>
              <Label htmlFor="description">Meta description</Label>
              <Input id="description" name="description" maxLength={320} />
            </div>
            <div>
              <Label htmlFor="ogImageUrl">Image Open Graph (URL)</Label>
              <Input id="ogImageUrl" name="ogImageUrl" type="url" />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="noIndex" className="accent-ink" /> Désindexer (noindex)
            </label>
            <Button type="submit" className="w-fit">
              Enregistrer
            </Button>
          </form>

          {(seoEntries ?? []).length > 0 && (
            <div className="mt-6 border-t border-line pt-4">
              <h3 className="mb-2 text-xs font-semibold uppercase text-muted">Dernières modifications</h3>
              <ul className="flex flex-col gap-1 text-sm">
                {(seoEntries ?? []).slice(0, 8).map((entry) => (
                  <li key={entry.id} className="text-muted">
                    <span className="font-medium text-ink">{entry.entity_type}</span> — {entry.title ?? "sans titre"}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-line bg-paper p-6">
          <h2 className="mb-4 font-display text-lg font-bold uppercase tracking-tight">Redirections</h2>
          <form action={createRedirectAction} className="mb-4 flex flex-wrap gap-2">
            <Input name="fromPath" placeholder="/ancienne-url" required className="flex-1" />
            <Input name="toPath" placeholder="/nouvelle-url" required className="flex-1" />
            <Select name="statusCode" defaultValue="301" className="w-auto">
              <option value="301">301 (permanent)</option>
              <option value="302">302 (temporaire)</option>
            </Select>
            <Button type="submit" variant="outline">
              Ajouter
            </Button>
          </form>
          <div className="flex flex-col gap-2">
            {(redirects ?? []).map((r) => (
              <div key={r.id} className="flex items-center justify-between rounded-lg border border-line px-3 py-2 text-sm">
                <span>
                  <code className="text-danger">{r.from_path}</code> → <code className="text-success">{r.to_path}</code>{" "}
                  <span className="text-muted">({r.status_code})</span>
                </span>
                <form action={deleteRedirectAction}>
                  <input type="hidden" name="id" value={r.id} />
                  <button type="submit" className="text-xs text-muted hover:text-danger">
                    Supprimer
                  </button>
                </form>
              </div>
            ))}
            {(redirects ?? []).length === 0 && <p className="text-sm text-muted">Aucune redirection configurée.</p>}
          </div>
        </section>
      </div>
    </div>
  );
}
