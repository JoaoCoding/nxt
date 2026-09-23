import { notFound } from "next/navigation";
import Image from "next/image";
import { AdminPageHeader } from "@/components/admin/page-header";
import { ProductForm } from "@/components/admin/product-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ImageUploader } from "@/components/admin/image-uploader";
import { requirePermission } from "@/lib/auth/rbac";
import { getAdminProductById } from "@/modules/admin/products/queries";
import { getProductCardImages } from "@/modules/content/settings";
import {
  addProductOptionAction,
  deleteProductImageAction,
  deleteProductOptionAction,
  deleteVariantAction,
  generateVariantsAction,
  moveOptionValueAction,
  moveProductOptionAction,
  moveVariantAction,
  updateProductAction,
  updateVariantAction,
  addProductImageAction,
  setProductImageVariantAction,
  setProductCardImageAction,
  removeProductCardImageAction,
} from "@/modules/admin/products/actions";

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePermission("products:write");
  const { id } = await params;
  const [data, cardImages] = await Promise.all([getAdminProductById(id), getProductCardImages()]);
  if (!data) notFound();
  const cardImageUrl = cardImages[id];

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
          <section className="border border-line bg-paper p-6">
            <h2 className="mb-4 nxt-display text-lg">Options</h2>
            <p className="mb-4 text-xs text-muted">
              L&apos;ordre des options décide leur ordre d&apos;affichage sur la fiche (ex. Format avant Goût) ;
              l&apos;ordre des valeurs décide laquelle est présélectionnée — remontez celle que vous voulez voir en
              premier.
            </p>
            <div className="mb-4 flex flex-col gap-3">
              {options.map((option, optionIndex) => (
                <div key={option.id} className="border border-line p-3 text-sm">
                  <div className="mb-2 flex items-center justify-between">
                    <strong>{option.name}</strong>
                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-1">
                        <form action={moveProductOptionAction.bind(null, option.id, "up")}>
                          <button
                            type="submit"
                            disabled={optionIndex === 0}
                            aria-label={`Monter l'option ${option.name}`}
                            className="flex h-6 w-6 items-center justify-center text-xs font-semibold text-muted hover:text-ink disabled:opacity-30"
                          >
                            ↑
                          </button>
                        </form>
                        <form action={moveProductOptionAction.bind(null, option.id, "down")}>
                          <button
                            type="submit"
                            disabled={optionIndex === options.length - 1}
                            aria-label={`Descendre l'option ${option.name}`}
                            className="flex h-6 w-6 items-center justify-center text-xs font-semibold text-muted hover:text-ink disabled:opacity-30"
                          >
                            ↓
                          </button>
                        </form>
                      </div>
                      <form action={deleteProductOptionAction}>
                        <input type="hidden" name="optionId" value={option.id} />
                        <input type="hidden" name="productId" value={id} />
                        <button type="submit" className="text-xs font-semibold uppercase text-muted hover:text-danger">
                          Supprimer l&apos;option
                        </button>
                      </form>
                    </div>
                  </div>
                  <ul className="flex flex-col gap-1">
                    {option.values.map((value, index) => (
                      <li key={value.id} className="flex items-center justify-between gap-2 border-t border-line py-1.5 first:border-t-0">
                        <span>{value.value}</span>
                        <div className="flex items-center gap-1">
                          <form action={moveOptionValueAction.bind(null, value.id, "up")}>
                            <button
                              type="submit"
                              disabled={index === 0}
                              aria-label={`Monter ${value.value}`}
                              className="flex h-6 w-6 items-center justify-center text-xs font-semibold text-muted hover:text-ink disabled:opacity-30"
                            >
                              ↑
                            </button>
                          </form>
                          <form action={moveOptionValueAction.bind(null, value.id, "down")}>
                            <button
                              type="submit"
                              disabled={index === option.values.length - 1}
                              aria-label={`Descendre ${value.value}`}
                              className="flex h-6 w-6 items-center justify-center text-xs font-semibold text-muted hover:text-ink disabled:opacity-30"
                            >
                              ↓
                            </button>
                          </form>
                        </div>
                      </li>
                    ))}
                  </ul>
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
          <section className="border border-line bg-paper p-6">
            <h2 className="mb-4 nxt-display text-lg">Variantes ({variants.length})</h2>
            <p className="mb-4 text-xs text-muted">
              L&apos;ordre ici décide notamment quelle variante ressort en priorité dans « souvent achetés ensemble ».
            </p>
            <div className="flex flex-col gap-3">
              {variants.map((variant, index) => (
                <form
                  key={variant.id}
                  action={updateVariantAction}
                  className="grid grid-cols-2 items-end gap-2 border border-line p-3 sm:grid-cols-7"
                >
                  <input type="hidden" name="variantId" value={variant.id} />
                  <input type="hidden" name="productId" value={id} />
                  <div className="flex items-center gap-1">
                    <button
                      type="submit"
                      formAction={moveVariantAction.bind(null, variant.id, "up")}
                      disabled={index === 0}
                      aria-label={`Monter ${variant.title ?? "la variante"}`}
                      className="flex h-7 w-7 items-center justify-center border border-line text-xs font-semibold text-muted hover:text-ink disabled:opacity-30"
                    >
                      ↑
                    </button>
                    <button
                      type="submit"
                      formAction={moveVariantAction.bind(null, variant.id, "down")}
                      disabled={index === variants.length - 1}
                      aria-label={`Descendre ${variant.title ?? "la variante"}`}
                      className="flex h-7 w-7 items-center justify-center border border-line text-xs font-semibold text-muted hover:text-ink disabled:opacity-30"
                    >
                      ↓
                    </button>
                  </div>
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
        <aside className="border border-line bg-paper p-6">
          <h2 className="mb-4 nxt-display text-lg">Images</h2>
          <p className="mb-4 text-xs text-muted">
            Une image « commune » apparaît pour toutes les variantes ; associée à une variante précise, elle ne
            s&apos;affiche que quand le client la sélectionne (ex. une photo par parfum).
          </p>
          <div className="mb-4 flex flex-col gap-3">
            {images.map((image) => (
              <div key={image.id} className="flex gap-3 border border-line p-2">
                <div className="group relative h-16 w-16 shrink-0 overflow-hidden bg-bone">
                  <Image src={image.url} alt={image.alt} fill className="object-cover" />
                  <form action={deleteProductImageAction} className="absolute right-0.5 top-0.5">
                    <input type="hidden" name="imageId" value={image.id} />
                    <input type="hidden" name="productId" value={id} />
                    <button type="submit" className="bg-ink/80 px-1 text-[10px] text-paper opacity-0 group-hover:opacity-100">
                      ✕
                    </button>
                  </form>
                </div>
                <form action={setProductImageVariantAction} className="flex flex-1 items-center gap-2">
                  <input type="hidden" name="imageId" value={image.id} />
                  <input type="hidden" name="productId" value={id} />
                  <select
                    name="variantId"
                    defaultValue={image.variant_id ?? ""}
                    className="nxt-focus w-full border border-line bg-paper px-2 py-1.5 text-xs"
                  >
                    <option value="">Commune à toutes les variantes</option>
                    {variants.map((variant) => (
                      <option key={variant.id} value={variant.id}>
                        {variant.title ?? variant.sku}
                      </option>
                    ))}
                  </select>
                  <button type="submit" className="shrink-0 text-xs font-semibold uppercase text-muted hover:text-ink">
                    OK
                  </button>
                </form>
              </div>
            ))}
          </div>
          <ImageUploader
            folder={`products/${id}`}
            hiddenFields={{ productId: id }}
            onUploaded={addProductImageAction}
            label="Ajouter l'image"
          />
        </aside>
      </div>

      {/* VIGNETTE BOUTIQUE */}
      <section className="mt-8 border border-line bg-paper p-6">
        <h2 className="mb-1 nxt-display text-lg">Vignette boutique</h2>
        <p className="mb-4 text-xs text-muted">
          Une image réservée aux grilles (boutique, accueil, « tu aimeras aussi »…). Elle remplace la première photo
          de la fiche produit uniquement sur ces vignettes — la fiche produit elle-même ne l&apos;affiche jamais.
        </p>
        {cardImageUrl && (
          <div className="mb-4 flex items-center gap-3">
            <div className="relative h-20 w-20 shrink-0 overflow-hidden bg-bone">
              <Image src={cardImageUrl} alt="" fill className="object-cover" />
            </div>
            <form action={removeProductCardImageAction}>
              <input type="hidden" name="productId" value={id} />
              <button type="submit" className="text-xs font-semibold uppercase text-muted hover:text-danger">
                Retirer — revenir à la première photo de la fiche
              </button>
            </form>
          </div>
        )}
        <ImageUploader
          folder={`products/${id}`}
          hiddenFields={{ productId: id }}
          onUploaded={setProductCardImageAction}
          label={cardImageUrl ? "Remplacer la vignette" : "Définir une vignette"}
        />
      </section>
    </div>
  );
}
