import { notFound } from "next/navigation";
import { AdminPageHeader } from "@/components/admin/page-header";
import { CollectionForm } from "@/components/admin/collection-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { requirePermission } from "@/lib/auth/rbac";
import { createServiceClient } from "@/lib/supabase/server";
import { addProductToCollectionAction, removeProductFromCollectionAction, updateCollectionAction } from "@/modules/admin/collections/actions";

export default async function EditCollectionPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePermission("collections:write");
  const { id } = await params;
  const db = createServiceClient();

  const { data: collection } = await db.from("collections").select("*").eq("id", id).maybeSingle();
  if (!collection) notFound();

  const { data: linksRaw } = await db.from("collection_products").select("product_id, products(id, name, slug)").eq("collection_id", id);
  const links = linksRaw as unknown as
    | { product_id: string; products: { id: string; name: string; slug: string } | { id: string; name: string; slug: string }[] | null }[]
    | null;

  const boundUpdate = updateCollectionAction.bind(null, id);

  return (
    <div>
      <AdminPageHeader title={collection.name} />
      <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
        <CollectionForm
          action={boundUpdate}
          submitLabel="Enregistrer"
          defaultValues={{
            name: collection.name,
            slug: collection.slug,
            description: collection.description,
            isVisible: collection.is_visible,
          }}
        />

        <aside className="rounded-2xl border border-line bg-paper p-6">
          <h2 className="mb-4 font-display text-lg font-bold uppercase tracking-tight">Produits</h2>
          <div className="mb-4 flex flex-col gap-2">
            {(links ?? []).map((link) => {
              const product = Array.isArray(link.products) ? link.products[0] : link.products;
              return (
                <div key={link.product_id} className="flex items-center justify-between rounded-lg border border-line px-3 py-2 text-sm">
                  <span>{product?.name}</span>
                  <form action={removeProductFromCollectionAction}>
                    <input type="hidden" name="collectionId" value={id} />
                    <input type="hidden" name="productId" value={link.product_id} />
                    <button type="submit" className="text-xs text-muted hover:text-danger">
                      Retirer
                    </button>
                  </form>
                </div>
              );
            })}
          </div>
          <form action={addProductToCollectionAction} className="flex gap-2">
            <input type="hidden" name="collectionId" value={id} />
            <Input name="productSlug" placeholder="slug-du-produit" required />
            <Button type="submit" variant="outline">
              Ajouter
            </Button>
          </form>
        </aside>
      </div>
    </div>
  );
}
