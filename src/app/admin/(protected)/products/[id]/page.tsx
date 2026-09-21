import { notFound } from "next/navigation";
import Image from "next/image";
import { AdminPageHeader } from "@/components/admin/page-header";
import { ProductForm } from "@/components/admin/product-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { requirePermission } from "@/lib/auth/rbac";
import { getAdminProductById } from "@/modules/admin/products/queries";
import {
  addProductOptionAction,
  deleteProductImageAction,
  deleteProductOptionAction,
  deleteVariantAction,
  generateVariantsAction,
  updateProductAction,
  updateVariantAction,
  uploadProductImageAction,
} from "@/modules/admin/products/actions";

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePermission("products:write");
  const { id } = await params;
  const data = await getAdminProductById(id);
  if (!data) notFound();

  const { product, options, variants, images, categories } = data;
  const boundUpdate = updateProductAction.bind(null, id);

  return (
    <div>
      <AdminPageHeader title={product.name} description={`/products/${product.slug}`} />

      <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="flex flex-col gap-8">
          <ProductForm
            action={boundUpdate}
            categories={categories}
            submitLabel="Enregistrer"
            defaultValues={{
              name: product.name,
              slug: product.slug,
              description: product.description,
              status: product.status,
              kind: product.kind,
              categoryId: product.category_id,
              isFeatured: product.is_featured,
              requiresShipping: product.requires_shipping,
            }}
          />

          {/* OPTIONS */}
          <section className="rounded-2xl border border-line bg-paper p-6">
            <h2 className="mb-4 font-display text-lg font-bold uppercase tracking-tight">Options</h2>
            <div className="mb-4 flex flex-col gap-2">
              {options.map((option) => (
                <div key={option.id} className="flex items-center justify-between rounded-lg border border-line px-4 py-2 text-sm">
                  <span>
                    <strong>{option.name}</strong> — {option.values.map((v) => v.value).join(", ")}
                  </span>
                  <form action={deleteProductOptionAction}>
                    <input type="hidden" name="optionId" value={option.id} />
                    <input type="hidden" name="productId" value={id} />
                    <button type="submit" className="text-xs font-semibold uppercase text-muted hover:text-danger">
                      Supprimer
                    </button>
                  </form>
                </div>
              ))}
            </div>

            <form action={addProductOptionAction} className="flex flex-wrap gap-2">
              <input type="hidden" name="productId" value={id} />
              <Input name="name" placeholder="Nom (ex: Taille)" className="w-40" required />
              <Input name="values" placeholder="Valeurs séparées par des virgules (S,M,L,XL)" className="flex-1" required />
              <Button type="submit" variant="outline">
                Ajouter
              </Button>
            </form>

            {options.length > 0 && (
              <form action={generateVariantsAction} className="mt-4">
                <input type="hidden" name="productId" value={id} />
                <Button type="submit" variant="subtle">
                  Générer les variantes manquantes
                </Button>
              </form>
            )}
          </section>

          {/* VARIANTS */}
          <section className="rounded-2xl border border-line bg-paper p-6">
            <h2 className="mb-4 font-display text-lg font-bold uppercase tracking-tight">Variantes ({variants.length})</h2>
            <div className="flex flex-col gap-3">
              {variants.map((variant) => (
                <form
                  key={variant.id}
                  action={updateVariantAction}
                  className="grid grid-cols-2 items-end gap-2 rounded-lg border border-line p-3 sm:grid-cols-6"
                >
                  <input type="hidden" name="variantId" value={variant.id} />
                  <input type="hidden" name="productId" value={id} />
                  <div className="col-span-2 sm:col-span-1">
                    <label className="text-xs text-muted">{variant.title ?? "Variante"}</label>
                    <Input name="sku" defaultValue={variant.sku} placeholder="SKU" />
                  </div>
                  <div>
                    <label className="text-xs text-muted">Prix (€)</label>
                    <Input name="price" type="number" step="0.01" defaultValue={(variant.price_cents / 100).toFixed(2)} />
                  </div>
                  <div>
                    <label className="text-xs text-muted">Prix barré (€)</label>
                    <Input
                      name="compareAtPrice"
                      type="number"
                      step="0.01"
                      defaultValue={variant.compare_at_price_cents ? (variant.compare_at_price_cents / 100).toFixed(2) : ""}
                    />
                  </div>
                  <div>
                    <label className="text-xs text-muted">Stock</label>
                    <Input name="availableStock" type="number" defaultValue={variant.available_stock} />
                  </div>
                  <div className="flex flex-col gap-1 text-xs">
                    <label className="flex items-center gap-1">
                      <input type="checkbox" name="isActive" defaultChecked={variant.is_active} className="accent-ink" /> Actif
                    </label>
                    <label className="flex items-center gap-1">
                      <input type="checkbox" name="allowPreorder" defaultChecked={variant.allow_preorder} className="accent-ink" /> Précommande
                    </label>
                  </div>
                  <div className="flex gap-2">
                    <Button type="submit" size="sm">
                      Enregistrer
                    </Button>
                    <button
                      type="submit"
                      formAction={deleteVariantAction}
                      className="text-xs font-semibold uppercase text-muted hover:text-danger"
                    >
                      Suppr.
                    </button>
                  </div>
                </form>
              ))}
              {variants.length === 0 && <p className="text-sm text-muted">Aucune variante. Ajoutez des options puis générez les variantes.</p>}
            </div>
          </section>
        </div>

        {/* IMAGES */}
        <aside className="rounded-2xl border border-line bg-paper p-6">
          <h2 className="mb-4 font-display text-lg font-bold uppercase tracking-tight">Images</h2>
          <div className="mb-4 grid grid-cols-3 gap-2">
            {images.map((image) => (
              <div key={image.id} className="group relative aspect-square overflow-hidden rounded-lg bg-bone">
                <Image src={image.url} alt={image.alt} fill className="object-cover" />
                <form action={deleteProductImageAction} className="absolute right-1 top-1">
                  <input type="hidden" name="imageId" value={image.id} />
                  <input type="hidden" name="productId" value={id} />
                  <button type="submit" className="rounded-full bg-ink/80 px-2 py-0.5 text-[10px] text-paper opacity-0 group-hover:opacity-100">
                    ✕
                  </button>
                </form>
              </div>
            ))}
          </div>
          <form action={uploadProductImageAction} className="flex flex-col gap-2" encType="multipart/form-data">
            <input type="hidden" name="productId" value={id} />
            <Input type="file" name="file" accept="image/*" required />
            <Input name="alt" placeholder="Texte alternatif (SEO/accessibilité)" />
            <Button type="submit" variant="outline">
              Uploader
            </Button>
          </form>
        </aside>
      </div>
    </div>
  );
}
