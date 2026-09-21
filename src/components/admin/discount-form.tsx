"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { createDiscountAction, type FormState } from "@/modules/admin/promotions/actions";

const initialState: FormState = { error: null };

export function DiscountForm() {
  const [state, formAction, pending] = useActionState(createDiscountAction, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-4 rounded-2xl border border-line bg-paper p-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="code">Code</Label>
          <Input id="code" name="code" required placeholder="NXT10" />
        </div>
        <div>
          <Label htmlFor="type">Type</Label>
          <Select id="type" name="type" defaultValue="percentage">
            <option value="percentage">Pourcentage</option>
            <option value="fixed">Montant fixe</option>
            <option value="free_shipping">Livraison gratuite</option>
          </Select>
        </div>
        <div>
          <Label htmlFor="percentage">Pourcentage (%)</Label>
          <Input id="percentage" name="percentage" type="number" step="0.01" placeholder="10" />
        </div>
        <div>
          <Label htmlFor="amount">Montant fixe (€)</Label>
          <Input id="amount" name="amount" type="number" step="0.01" placeholder="5" />
        </div>
        <div>
          <Label htmlFor="minSubtotal">Montant minimum (€)</Label>
          <Input id="minSubtotal" name="minSubtotal" type="number" step="0.01" defaultValue={0} />
        </div>
        <div>
          <Label htmlFor="appliesTo">S&apos;applique à</Label>
          <Select id="appliesTo" name="appliesTo" defaultValue="all">
            <option value="all">Toute la boutique</option>
            <option value="products">Produits spécifiques</option>
            <option value="collections">Collections spécifiques</option>
          </Select>
        </div>
        <div>
          <Label htmlFor="startsAt">Date de début</Label>
          <Input id="startsAt" name="startsAt" type="datetime-local" />
        </div>
        <div>
          <Label htmlFor="endsAt">Date de fin (optionnel)</Label>
          <Input id="endsAt" name="endsAt" type="datetime-local" />
        </div>
        <div>
          <Label htmlFor="usageLimit">Limite d&apos;utilisation totale</Label>
          <Input id="usageLimit" name="usageLimit" type="number" placeholder="100" />
        </div>
        <div>
          <Label htmlFor="usageLimitPerCustomer">Limite par client</Label>
          <Input id="usageLimitPerCustomer" name="usageLimitPerCustomer" type="number" placeholder="1" />
        </div>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="isActive" defaultChecked className="accent-ink" /> Actif
      </label>
      {state.error && <p className="text-sm text-danger">{state.error}</p>}
      <Button type="submit" disabled={pending} className="w-fit">
        {pending ? "Création…" : "Créer le code"}
      </Button>
    </form>
  );
}
