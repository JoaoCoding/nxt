"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { createDiscountAction, type FormState } from "@/modules/admin/promotions/actions";

const initialState: FormState = { error: null };

type Option = { id: string; name: string };

export function DiscountForm({ products = [], collections = [] }: { products?: Option[]; collections?: Option[] }) {
  const [state, formAction, pending] = useActionState(createDiscountAction, initialState);
  const [appliesTo, setAppliesTo] = useState<"all" | "products" | "collections">("all");

  return (
    <form action={formAction} className="flex flex-col gap-4 border border-line bg-paper p-6">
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
          <Select
            id="appliesTo"
            name="appliesTo"
            value={appliesTo}
            onChange={(e) => setAppliesTo(e.target.value as typeof appliesTo)}
          >
            <option value="all">Toute la boutique</option>
            <option value="products">Article(s) spécifique(s)</option>
            <option value="collections">Une famille d&apos;articles (collection)</option>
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

      {appliesTo === "products" && (
        <div>
          <Label>Article(s) concerné(s)</Label>
          {products.length === 0 ? (
            <p className="text-sm text-muted">Aucun produit disponible.</p>
          ) : (
            <div className="flex max-h-48 flex-col gap-1.5 overflow-y-auto rounded-lg border border-line p-3">
              {products.map((product) => (
                <label key={product.id} className="flex items-center gap-2 text-sm">
                  <input type="checkbox" name="productIds" value={product.id} className="accent-ink" />
                  {product.name}
                </label>
              ))}
            </div>
          )}
        </div>
      )}

      {appliesTo === "collections" && (
        <div>
          <Label>Collection(s) concernée(s)</Label>
          {collections.length === 0 ? (
            <p className="text-sm text-muted">Aucune collection disponible.</p>
          ) : (
            <div className="flex max-h-48 flex-col gap-1.5 overflow-y-auto rounded-lg border border-line p-3">
              {collections.map((collection) => (
                <label key={collection.id} className="flex items-center gap-2 text-sm">
                  <input type="checkbox" name="collectionIds" value={collection.id} className="accent-ink" />
                  {collection.name}
                </label>
              ))}
            </div>
          )}
        </div>
      )}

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
