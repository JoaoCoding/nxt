"use client";

import { useActionState } from "react";
import { Input, Label, Select } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { formatMoney } from "@/lib/money";
import { createCheckoutSessionAction, type CheckoutActionState } from "@/modules/checkout/actions";

const initialState: CheckoutActionState = { error: null };

export function CheckoutForm({
  standardShippingCents,
  expressShippingCents,
  standardDelay,
  expressDelay,
  expressEnabled,
  discountCode,
}: {
  standardShippingCents: number;
  expressShippingCents: number;
  standardDelay: string;
  expressDelay: string;
  expressEnabled: boolean;
  discountCode: string | null;
}) {
  const [state, formAction, pending] = useActionState(createCheckoutSessionAction, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-8">
      <input type="hidden" name="billingSameAsShipping" value="on" />
      {discountCode && <input type="hidden" name="discountCode" value={discountCode} />}

      <section>
        <h2 className="mb-4 nxt-display text-lg">Contact</h2>
        <Label htmlFor="email">Email</Label>
        <Input id="email" name="email" type="email" required placeholder="vous@exemple.com" />
      </section>

      <section>
        <h2 className="mb-4 nxt-display text-lg">Adresse de livraison</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Label htmlFor="fullName">Nom complet</Label>
            <Input id="fullName" name="fullName" required />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="line1">Adresse</Label>
            <Input id="line1" name="line1" required />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="line2">Complément (optionnel)</Label>
            <Input id="line2" name="line2" />
          </div>
          <div>
            <Label htmlFor="postalCode">Code postal</Label>
            <Input id="postalCode" name="postalCode" required />
          </div>
          <div>
            <Label htmlFor="city">Ville</Label>
            <Input id="city" name="city" required />
          </div>
          <div>
            <Label htmlFor="countryCode">Pays</Label>
            <Select id="countryCode" name="countryCode" defaultValue="FR">
              <option value="FR">France</option>
              <option value="BE">Belgique</option>
              <option value="CH">Suisse</option>
              <option value="LU">Luxembourg</option>
            </Select>
          </div>
          <div>
            <Label htmlFor="phone">Téléphone (optionnel)</Label>
            <Input id="phone" name="phone" type="tel" />
          </div>
        </div>
      </section>

      <section>
        <h2 className="mb-4 nxt-display text-lg">Livraison</h2>
        <div className="flex flex-col gap-3">
          <label className="flex cursor-pointer items-center justify-between border border-line px-4 py-3 has-[:checked]:border-ink">
            <span className="flex items-center gap-3 text-sm font-medium">
              <input type="radio" name="shippingMethod" value="standard" defaultChecked className="accent-ink" />
              {`Standard (${standardDelay})`}
            </span>
            <span className="text-sm font-semibold">{standardShippingCents === 0 ? "Gratuit" : formatMoney(standardShippingCents)}</span>
          </label>
          {expressEnabled && (
            <label className="flex cursor-pointer items-center justify-between border border-line px-4 py-3 has-[:checked]:border-ink">
              <span className="flex items-center gap-3 text-sm font-medium">
                <input type="radio" name="shippingMethod" value="express" className="accent-ink" />
                {`Express (${expressDelay})`}
              </span>
              <span className="text-sm font-semibold">{formatMoney(expressShippingCents)}</span>
            </label>
          )}
        </div>
      </section>

      {state.error && <p className="text-sm text-danger">{state.error}</p>}

      <Button type="submit" variant="primary" size="lg" disabled={pending} className="w-full">
        {pending ? "Redirection vers le paiement…" : "Payer maintenant"}
      </Button>
      <p className="text-center text-xs text-muted">Paiement sécurisé par Stripe. Vos informations bancaires ne sont jamais stockées par NXT.</p>
    </form>
  );
}
