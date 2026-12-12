"use client";

import { useActionState } from "react";
import { Check, FileText, Settings2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { SectionCard } from "@/components/admin/section-card";
import { Toggle } from "@/components/admin/toggle";
import type { FormState } from "@/modules/admin/products/actions";

type State = FormState & { savedAt?: number };
const initialState: State = { error: null };

const STATUSES = [
  { value: "draft", label: "Brouillon", hint: "Invisible en boutique" },
  { value: "active", label: "Actif", hint: "En vente" },
  { value: "archived", label: "Archivé", hint: "Retiré du catalogue" },
] as const;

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
  // On enveloppe l'action pour pouvoir afficher « Enregistré » après un succès.
  const [state, formAction, pending] = useActionState<State, FormData>(async (prev, formData) => {
    const result = await action(prev, formData);
    return result.error ? result : { ...result, savedAt: Date.now() };
  }, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <SectionCard id="infos" icon={FileText} title="Informations" description="Ce que voit le client sur la fiche produit.">
        <div className="flex flex-col gap-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="name">Nom du produit</Label>
              <Input id="name" name="name" required defaultValue={defaultValues?.name} />
            </div>
            <div>
              <Label htmlFor="slug">Adresse (URL)</Label>
              <div className="relative">
                <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm text-muted">/products/</span>
                <Input id="slug" name="slug" placeholder="auto" defaultValue={defaultValues?.slug} className="pl-[5.25rem]" />
              </div>
            </div>
          </div>

          <div>
            <Label htmlFor="description">Description</Label>
            <Textarea id="description" name="description" rows={8} defaultValue={defaultValues?.description ?? ""} />
            <details className="mt-2 text-xs text-muted">
              <summary className="cursor-pointer font-semibold text-ink/70 hover:text-ink">Astuces de mise en forme</summary>
              <p className="mt-1.5 leading-relaxed">
                Une ligne qui commence par <code>-</code> devient un argument coché sur la fiche. Une ligne au format{" "}
                <code>Matière : 100% coton</code> devient une ligne de la fiche technique. Le reste forme le texte de
                l&apos;onglet Description.
              </p>
            </details>
          </div>
        </div>
      </SectionCard>

      <SectionCard id="visibilite" icon={Settings2} title="Visibilité et classement">
        <div className="flex flex-col gap-5">
          <fieldset>
            <legend className="mb-1.5 text-xs font-semibold">Statut</legend>
            <div className="grid grid-cols-3 gap-2">
              {STATUSES.map((s) => (
                <label key={s.value} className="cursor-pointer">
                  <input
                    type="radio"
                    name="status"
                    value={s.value}
                    defaultChecked={(defaultValues?.status ?? "draft") === s.value}
                    className="peer sr-only"
                  />
                  <span className="block rounded-xl border border-black/10 px-3 py-2.5 text-center transition-colors peer-checked:border-ink peer-checked:bg-ink peer-checked:text-paper peer-focus-visible:ring-4 peer-focus-visible:ring-accent/50 hover:border-ink/40">
                    <span className="block text-sm font-semibold">{s.label}</span>
                    <span className="hidden text-[11px] opacity-60 sm:block">{s.hint}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="kind">Type</Label>
              <Select id="kind" name="kind" defaultValue={defaultValues?.kind ?? "clothing"}>
                <option value="clothing">Clothing</option>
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

          <div className="grid gap-4 rounded-2xl bg-bone/70 p-4 sm:grid-cols-2">
            <Toggle name="isFeatured" label="Mis en avant" hint="Remonte sur l'accueil" defaultChecked={defaultValues?.isFeatured} />
            <Toggle
              name="requiresShipping"
              label="Nécessite une livraison"
              hint="Désactive-le pour un produit numérique"
              defaultChecked={defaultValues?.requiresShipping ?? true}
            />
          </div>
        </div>
      </SectionCard>

      {/* Barre d'enregistrement toujours visible pendant l'édition */}
      <div className="sticky bottom-4 z-20 flex items-center justify-between gap-3 rounded-2xl border border-black/10 bg-white/90 px-4 py-3 shadow-[0_12px_32px_-8px_rgba(0,0,0,0.25)] backdrop-blur">
        <p aria-live="polite" className="min-w-0 truncate text-sm">
          {state.error ? (
            <span className="font-medium text-danger">{state.error}</span>
          ) : pending ? (
            <span className="text-muted">Enregistrement…</span>
          ) : state.savedAt ? (
            <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
              <Check size={15} strokeWidth={3} /> Modifications enregistrées
            </span>
          ) : (
            <span className="text-muted">Pense à enregistrer tes modifications.</span>
          )}
        </p>
        <Button type="submit" disabled={pending} variant="primary">
          {pending ? "Enregistrement…" : submitLabel}
        </Button>
      </div>
    </form>
  );
}
