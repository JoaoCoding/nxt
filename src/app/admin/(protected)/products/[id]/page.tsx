import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ChevronDown, ChevronUp, ExternalLink, Images, Layers, ListTree, Plus, Sparkles, Trash2, X } from "lucide-react";
import { AutoSubmitSelect } from "@/components/admin/auto-submit-select";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { ImageUploader } from "@/components/admin/image-uploader";
import { ProductForm } from "@/components/admin/product-form";
import { SectionCard } from "@/components/admin/section-card";
import { VariantsTable } from "@/components/admin/variants-table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { requirePermission } from "@/lib/auth/rbac";
import { cn } from "@/lib/utils";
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
  updateVariantsAction,
  addProductImageAction,
  setProductImageVariantAction,
  setProductCardImageAction,
  removeProductCardImageAction,
} from "@/modules/admin/products/actions";

const STATUS_PILL: Record<string, { label: string; className: string }> = {
  draft: { label: "Brouillon", className: "bg-neutral-200 text-neutral-700" },
  active: { label: "Actif", className: "bg-emerald-100 text-emerald-800" },
  archived: { label: "Archivé", className: "bg-amber-100 text-amber-800" },
};

const ICON_BTN =
  "flex h-7 w-7 items-center justify-center rounded-lg text-muted transition-colors hover:bg-bone hover:text-ink disabled:pointer-events-none disabled:opacity-25";

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePermission("products:write");
  const { id } = await params;
  const [data, cardImages] = await Promise.all([getAdminProductById(id), getProductCardImages()]);
  if (!data) notFound();
  const cardImageUrl = cardImages[id];

  const { product, options, variants, images, categories } = data;
  const boundUpdate = updateProductAction.bind(null, id);
  const status = STATUS_PILL[product.status] ?? STATUS_PILL.draft;

  return (
    <div className="mx-auto max-w-7xl">
      {/* En-tête */}
      <div className="animate-fade-up mb-2">
        <Link href="/admin/products" className="mb-3 inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-ink">
          <ArrowLeft size={14} /> Produits
        </Link>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="admin-num text-3xl font-extrabold md:text-4xl">{product.name}</h1>
              <span className={cn("rounded-full px-2.5 py-1 text-[11px] font-bold", status.className)}>{status.label}</span>
            </div>
            <p className="mt-1 text-sm text-muted">
              /products/{product.slug} · {variants.length} variante{variants.length > 1 ? "s" : ""} · {images.length} image{images.length > 1 ? "s" : ""}
            </p>
          </div>
          <Link
            href={`/products/${product.slug}`}
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-semibold shadow-sm ring-1 ring-black/[0.08] transition-colors hover:bg-ink hover:text-paper"
          >
            Voir en boutique <ExternalLink size={13} />
          </Link>
        </div>
      </div>

      {/* Navigation par ancres, collée en haut pendant le défilement */}
      <nav className="sticky top-14 z-20 -mx-4 mb-6 flex gap-2 overflow-x-auto bg-[#f2f2f0]/85 px-4 py-3 backdrop-blur md:top-0 md:-mx-10 md:px-10">
        {[
          ["#infos", "Informations"],
          ["#options", "Options"],
          ["#variantes", `Variantes (${variants.length})`],
          ["#images", "Images"],
        ].map(([href, label]) => (
          <a
            key={href}
            href={href}
            className="shrink-0 rounded-full bg-white px-4 py-1.5 text-xs font-semibold shadow-sm ring-1 ring-black/[0.06] transition-colors hover:bg-ink hover:text-paper"
          >
            {label}
          </a>
        ))}
      </nav>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-6">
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
          <SectionCard
            id="options"
            icon={ListTree}
            title="Options"
            description="L'ordre des options décide de leur ordre sur la fiche (ex. Format avant Goût). L'ordre des valeurs décide laquelle est présélectionnée : la première."
          >
            <div className="mb-4 flex flex-col gap-3">
              {options.length === 0 && (
                <p className="rounded-2xl bg-bone px-4 py-6 text-center text-sm text-muted">
                  Aucune option. Ajoute par exemple <strong>Taille</strong> avec S, M, L, XL.
                </p>
              )}
              {options.map((option, optionIndex) => (
                <div key={option.id} className="rounded-2xl border border-black/[0.07] p-3">
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <strong className="text-sm">{option.name}</strong>
                      <span className="rounded-full bg-bone px-2 py-0.5 text-[11px] font-semibold text-muted">{option.values.length}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <form action={moveProductOptionAction.bind(null, option.id, "up")}>
                        <button type="submit" disabled={optionIndex === 0} aria-label={`Monter l'option ${option.name}`} className={ICON_BTN}>
                          <ChevronUp size={16} />
                        </button>
                      </form>
                      <form action={moveProductOptionAction.bind(null, option.id, "down")}>
                        <button type="submit" disabled={optionIndex === options.length - 1} aria-label={`Descendre l'option ${option.name}`} className={ICON_BTN}>
                          <ChevronDown size={16} />
                        </button>
                      </form>
                      <form action={deleteProductOptionAction}>
                        <input type="hidden" name="optionId" value={option.id} />
                        <input type="hidden" name="productId" value={id} />
                        <ConfirmButton
                          message={`Supprimer l'option « ${option.name} » et ses valeurs ?`}
                          aria-label={`Supprimer l'option ${option.name}`}
                          className={cn(ICON_BTN, "hover:bg-red-50 hover:text-danger")}
                        >
                          <Trash2 size={15} />
                        </ConfirmButton>
                      </form>
                    </div>
                  </div>
                  <ul>
                    {option.values.map((value, index) => (
                      <li key={value.id} className="flex items-center justify-between gap-2 rounded-lg px-2 py-1 text-sm hover:bg-bone/70">
                        <span className="flex items-center gap-2">
                          {value.value}
                          {index === 0 && <span className="rounded-full bg-accent/30 px-2 py-0.5 text-[10px] font-bold text-ink/70">Présélectionnée</span>}
                        </span>
                        <div className="flex items-center gap-0.5">
                          <form action={moveOptionValueAction.bind(null, value.id, "up")}>
                            <button type="submit" disabled={index === 0} aria-label={`Monter ${value.value}`} className={ICON_BTN}>
                              <ChevronUp size={15} />
                            </button>
                          </form>
                          <form action={moveOptionValueAction.bind(null, value.id, "down")}>
                            <button type="submit" disabled={index === option.values.length - 1} aria-label={`Descendre ${value.value}`} className={ICON_BTN}>
                              <ChevronDown size={15} />
                            </button>
                          </form>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            <form action={addProductOptionAction} className="flex flex-wrap gap-2 rounded-2xl bg-bone/70 p-3">
              <input type="hidden" name="productId" value={id} />
              <Input name="name" placeholder="Nom (ex : Taille)" className="sm:w-40" required />
              <Input name="values" placeholder="Valeurs séparées par des virgules : S, M, L, XL" className="min-w-0 flex-1" required />
              <Button type="submit" variant="primary">
                <Plus size={14} /> Ajouter
              </Button>
            </form>
          </SectionCard>
        </div>

        {/* IMAGES — colonne latérale qui suit le défilement */}
        <aside className="flex min-w-0 flex-col gap-6 lg:sticky lg:top-16 lg:max-h-[calc(100vh-5rem)] lg:self-start lg:overflow-y-auto lg:pb-1">
          <SectionCard
            id="images"
            icon={Images}
            title={`Images (${images.length})`}
            description="« Commune » = visible pour toutes les variantes. Associée à une variante, elle ne s'affiche que quand le client la sélectionne (ex. une photo par parfum). La première est l'image principale."
          >
            {images.length > 0 && (
              <div className="mb-4 grid grid-cols-2 gap-3">
                {images.map((image, i) => (
                  <div key={image.id} className="rounded-2xl border border-black/[0.07] p-2">
                    <div className="relative aspect-square overflow-hidden rounded-xl bg-bone">
                      <Image src={image.url} alt={image.alt} fill sizes="160px" className="object-cover" />
                      {i === 0 && (
                        <span className="absolute left-1.5 top-1.5 rounded-full bg-ink px-2 py-0.5 text-[10px] font-bold text-paper">Principale</span>
                      )}
                      <form action={deleteProductImageAction} className="absolute right-1.5 top-1.5">
                        <input type="hidden" name="imageId" value={image.id} />
                        <input type="hidden" name="productId" value={id} />
                        <ConfirmButton
                          message="Supprimer cette image ?"
                          aria-label="Supprimer l'image"
                          className="flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-ink shadow transition-colors hover:bg-danger hover:text-white"
                        >
                          <X size={14} />
                        </ConfirmButton>
                      </form>
                    </div>
                    <form action={setProductImageVariantAction} className="mt-2">
                      <input type="hidden" name="imageId" value={image.id} />
                      <input type="hidden" name="productId" value={id} />
                      <AutoSubmitSelect name="variantId" defaultValue={image.variant_id ?? ""} aria-label="Variante associée">
                        <option value="">Commune</option>
                        {variants.map((variant) => (
                          <option key={variant.id} value={variant.id}>
                            {variant.title ?? variant.sku}
                          </option>
                        ))}
                      </AutoSubmitSelect>
                    </form>
                  </div>
                ))}
              </div>
            )}
            <ImageUploader
              folder={`products/${id}`}
              hiddenFields={{ productId: id }}
              onUploaded={addProductImageAction}
              label="Ajouter des images"
              multiple
            />
          </SectionCard>

          {/* VIGNETTE BOUTIQUE */}
          <SectionCard
            title="Vignette boutique"
            description="Image réservée aux grilles (boutique, accueil, « tu aimeras aussi »). Elle remplace la première photo uniquement sur ces vignettes — jamais sur la fiche produit."
          >
            {cardImageUrl && (
              <div className="mb-4 flex items-center gap-3">
                <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-bone">
                  <Image src={cardImageUrl} alt="" fill sizes="80px" className="object-cover" />
                </div>
                <form action={removeProductCardImageAction}>
                  <input type="hidden" name="productId" value={id} />
                  <ConfirmButton
                    message="Retirer la vignette et revenir à la première photo de la fiche ?"
                    className="text-xs font-semibold text-muted underline underline-offset-4 hover:text-danger"
                  >
                    Retirer la vignette
                  </ConfirmButton>
                </form>
              </div>
            )}
            <ImageUploader
              folder={`products/${id}`}
              hiddenFields={{ productId: id }}
              onUploaded={setProductCardImageAction}
              label={cardImageUrl ? "Remplacer la vignette" : "Définir une vignette"}
            />
          </SectionCard>
        </aside>
      </div>

      {/* VARIANTES — pleine largeur : un tableau a besoin de place */}
      <SectionCard
        id="variantes"
        icon={Layers}
        title={`Variantes (${variants.length})`}
        description="Modifie plusieurs lignes, puis enregistre tout d'un coup. Coche des lignes pour appliquer un prix ou un stock à la sélection. L'ordre décide aussi quelle variante ressort dans « souvent achetés ensemble »."
        className="mt-6"
        action={
          options.length > 0 ? (
            <form action={generateVariantsAction}>
              <input type="hidden" name="productId" value={id} />
              <Button type="submit" variant="subtle" size="sm">
                <Sparkles size={13} /> Générer les manquantes
              </Button>
            </form>
          ) : undefined
        }
      >
        {variants.length === 0 ? (
          <p className="rounded-2xl bg-bone px-4 py-8 text-center text-sm text-muted">
            Aucune variante. Ajoute des options, puis clique sur « Générer les manquantes ».
          </p>
        ) : (
          <VariantsTable
            productId={id}
            variants={variants}
            onSave={updateVariantsAction}
            onDelete={deleteVariantAction}
            onMove={moveVariantAction}
          />
        )}
      </SectionCard>
    </div>
  );
}
