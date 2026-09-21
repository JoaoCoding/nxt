import { AdminPageHeader } from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { requirePermission } from "@/lib/auth/rbac";
import { createServiceClient } from "@/lib/supabase/server";
import { createCategoryAction, deleteCategoryAction, updateCategoryAction } from "@/modules/admin/categories/actions";

export default async function AdminCategoriesPage() {
  await requirePermission("products:read");
  const db = createServiceClient();
  const { data: categories } = await db.from("categories").select("id, name, slug, kind, parent_id, is_visible, position").order("position");

  return (
    <div>
      <AdminPageHeader title="Catégories" description={`${categories?.length ?? 0} catégories`} />

      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="overflow-x-auto rounded-2xl border border-line bg-paper">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-muted">
                <th className="px-4 py-3">Nom</th>
                <th className="px-2 py-3">Slug</th>
                <th className="px-2 py-3">Type</th>
                <th className="px-2 py-3">Visible</th>
                <th className="px-2 py-3">Position</th>
                <th className="px-2 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {(categories ?? []).map((cat) => (
                <tr key={cat.id} className="border-b border-line last:border-0">
                  <td colSpan={6} className="p-0">
                    <form action={updateCategoryAction} className="grid grid-cols-6 items-center gap-2 px-4 py-2">
                      <input type="hidden" name="id" value={cat.id} />
                      <Input name="name" defaultValue={cat.name} className="col-span-2 h-9" />
                      <span className="text-xs text-muted">{cat.slug}</span>
                      <span className="text-xs capitalize text-muted">{cat.kind}</span>
                      <label className="flex items-center gap-1 text-xs">
                        <input type="checkbox" name="isVisible" defaultChecked={cat.is_visible} className="accent-ink" /> Visible
                      </label>
                      <div className="flex items-center gap-2">
                        <Input name="position" type="number" defaultValue={cat.position} className="h-9 w-16" />
                        <Button type="submit" size="sm" variant="subtle">
                          OK
                        </Button>
                        <button
                          type="submit"
                          formAction={deleteCategoryAction}
                          className="text-xs font-semibold uppercase text-muted hover:text-danger"
                        >
                          Suppr.
                        </button>
                      </div>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <form action={createCategoryAction} className="flex h-fit flex-col gap-3 rounded-2xl border border-line bg-paper p-6">
          <h2 className="font-display text-lg font-bold uppercase tracking-tight">Nouvelle catégorie</h2>
          <div>
            <Label htmlFor="name">Nom</Label>
            <Input id="name" name="name" required />
          </div>
          <div>
            <Label htmlFor="slug">Slug</Label>
            <Input id="slug" name="slug" required placeholder="oversized" />
          </div>
          <div>
            <Label htmlFor="kind">Type</Label>
            <Select id="kind" name="kind" defaultValue="clothing">
              <option value="clothing">Clothing</option>
              <option value="nutrition">Nutrition</option>
              <option value="other">Autre</option>
            </Select>
          </div>
          <div>
            <Label htmlFor="parentId">Catégorie parente</Label>
            <Select id="parentId" name="parentId" defaultValue="">
              <option value="">Aucune</option>
              {(categories ?? [])
                .filter((c) => !c.parent_id)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
            </Select>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="isVisible" defaultChecked className="accent-ink" /> Visible
          </label>
          <Button type="submit">Créer</Button>
        </form>
      </div>
    </div>
  );
}
