"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import type { FormState } from "@/modules/admin/products/actions";

const initialState: FormState = { error: null };

export function ProductForm({
  action,
  categories,
  defaultValues,
  submitLabel,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  categories: { id: string; name: string; kind: string }[];
  defaultValues?: {
    name: string;
    slug: string;
    description: string | null;
    status: string;
    kind: string;
    categoryId: string | null;
    isFeatured: boolean;
    requiresShipping: boolean;
  };
  submitLabel: string;
}) {
  const [state, formAction, pending] = useActionState(action, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-5 border border-line bg-paper p-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="name">Nom du produit</Label>
          <Input id="name" name="name" required defaultValue={defaultValues?.name} />
        </div>
        <div>
          <Label htmlFor="slug">Slug (URL)</Label>
          <Input id="slug" name="slug" placeholder="auto-généré si vide" defaultValue={defaultValues?.slug} />
        </div>
      </div>

      <div>
        <Label htmlFor="description">Description</Label>
        <Textarea id="description" name="description" rows={8} defaultValue={defaultValues?.description ?? ""} />
        <p className="mt-1.5 text-xs text-muted">
          Une ligne qui commence par <code>-</code> devient un argument coché sur la fiche. Une ligne au format{" "}
          <code>Matière : 100% coton</code> devient une ligne de la fiche technique. Le reste forme le texte de
          l&apos;onglet Description.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <Label htmlFor="status">Statut</Label>
          <Select id="status" name="status" defaultValue={defaultValues?.status ?? "draft"}>
            <option value="draft">Brouillon</option>
            <option value="active">Actif</option>
            <option value="archived">Archivé</option>
          </Select>
        </div>
        <div>
          <Label htmlFor="kind">Type</Label>
          <Select id="kind" name="kind" defaultValue={defaultValues?.kind ?? "clothing"}>
            <option value="clothing">Clothing</option>
            <option value="nutrition">Nutrition</option>
            <option value="other">Autre</option>
          </Select>
        </div>
        <div>
          <Label htmlFor="categoryId">Catégorie</Label>
          <Select id="categoryId" name="categoryId" defaultValue={defaultValues?.categoryId ?? ""}>
            <option value="">—</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div className="flex flex-wrap gap-6">
        <label className="flex items-center gap-2 text-sm font-medium">
          <input type="checkbox" name="isFeatured" defaultChecked={defaultValues?.isFeatured} className="accent-ink" />
          Produit mis en avant
        </label>
        <label className="flex items-center gap-2 text-sm font-medium">
          <input type="checkbox" name="requiresShipping" defaultChecked={defaultValues?.requiresShipping ?? true} className="accent-ink" />
          Nécessite une livraison
        </label>
      </div>

      {state.error && <p className="text-sm text-danger">{state.error}</p>}

      <Button type="submit" disabled={pending} className="w-fit">
        {pending ? "Enregistrement…" : submitLabel}
      </Button>
    </form>
  );
}
