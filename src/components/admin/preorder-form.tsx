"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { createPreorderAction, type FormState } from "@/modules/admin/preorders/actions";

const initialState: FormState = { error: null };

export function PreorderForm({ products }: { products: { id: string; name: string }[] }) {
  const [state, formAction, pending] = useActionState(createPreorderAction, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-4 rounded-2xl border border-line bg-paper p-6">
      <div>
        <Label htmlFor="productId">Produit</Label>
        <Select id="productId" name="productId" required defaultValue="">
          <option value="" disabled>
            Sélectionner un produit
          </option>
          {products.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </Select>
      </div>
      <div>
        <Label htmlFor="name">Nom de la précommande</Label>
        <Input id="name" name="name" required placeholder="Archive 001 — Restock" />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="goalUnits">Objectif (unités)</Label>
          <Input id="goalUnits" name="goalUnits" type="number" required min={1} />
        </div>
        <div>
          <Label htmlFor="maxUnits">Maximum (optionnel)</Label>
          <Input id="maxUnits" name="maxUnits" type="number" min={1} />
        </div>
        <div>
          <Label htmlFor="startsAt">Début</Label>
          <Input id="startsAt" name="startsAt" type="datetime-local" />
        </div>
        <div>
          <Label htmlFor="endsAt">Fin</Label>
          <Input id="endsAt" name="endsAt" type="datetime-local" />
        </div>
      </div>
      <div>
        <Label htmlFor="status">Statut</Label>
        <Select id="status" name="status" defaultValue="scheduled">
          <option value="scheduled">Programmée</option>
          <option value="active">Active</option>
        </Select>
      </div>
      {state.error && <p className="text-sm text-danger">{state.error}</p>}
      <Button type="submit" disabled={pending} className="w-fit">
        {pending ? "Création…" : "Créer la précommande"}
      </Button>
    </form>
  );
}
