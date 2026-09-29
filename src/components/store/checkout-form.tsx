"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { Input, Label, Select } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { formatMoney } from "@/lib/money";
import { createCheckoutSessionAction, type CheckoutActionState } from "@/modules/checkout/actions";
import type { SavedShippingAddress } from "@/modules/customers/queries";

const initialState: CheckoutActionState = { error: null };

// NXT ne livre qu'en France : la valeur est toujours "FR", jamais choisie par le client.
const COUNTRY_LABELS: Record<string, string> = { FR: "France" };

export function CheckoutForm({
  standardShippingCents,
  expressShippingCents,
  standardDelay,
  expressDelay,
  expressEnabled,
  discountCode,
  savedEmail,
  savedAddresses,
}: {
  standardShippingCents: number;
  expressShippingCents: number;
  standardDelay: string;
  expressDelay: string;
  expressEnabled: boolean;
  discountCode: string | null;
  savedEmail: string | null;
  savedAddresses: SavedShippingAddress[];
}) {
  const [state, formAction, pending] = useActionState(createCheckoutSessionAction, initialState);
  // Un client déjà inscrit n'a pas à ressaisir ce qu'on connaît déjà : on
  // affiche un résumé, et le formulaire ne réapparaît que s'il clique « Modifier ».
  const [editingEmail, setEditingEmail] = useState(!savedEmail);
  const [editingAddress, setEditingAddress] = useState(savedAddresses.length === 0);
  const [selectedAddressId, setSelectedAddressId] = useState(savedAddresses[0]?.id ?? "new");
  const selectedAddress = savedAddresses.find((a) => a.id === selectedAddressId) ?? null;

  function cancelAddressEdit() {
    setSelectedAddressId(savedAddresses[0]?.id ?? "new");
    setEditingAddress(false);
  }

  return (
    <form action={formAction} className="flex flex-col gap-6">
      <input type="hidden" name="billingSameAsShipping" value="on" />
      {discountCode && <input type="hidden" name="discountCode" value={discountCode} />}

      <section>
        <h2 className="mb-3 nxt-display text-base">Contact</h2>
        {!editingEmail && savedEmail ? (
          <div className="flex items-center justify-between gap-4 rounded-xl border border-line bg-bone px-4 py-3 text-sm">
            <span>{savedEmail}</span>
            <button
              type="button"
              onClick={() => setEditingEmail(true)}
              className="nxt-focus shrink-0 text-xs font-semibold uppercase tracking-wide underline underline-offset-2 hover:text-muted"
            >
              Modifier
            </button>
            <input type="hidden" name="email" value={savedEmail} />
          </div>
        ) : (
          <>
            <Label htmlFor="email">Email</Label>
            <Input id="email" name="email" type="email" required defaultValue={savedEmail ?? ""} placeholder="vous@exemple.com" />
          </>
        )}
      </section>

      <section>
        <h2 className="mb-3 nxt-display text-base">Adresse de livraison</h2>
        {!editingAddress && selectedAddress ? (
          <div className="flex items-start justify-between gap-4 rounded-xl border border-line bg-bone px-4 py-3 text-sm">
            <div>
              <p className="font-semibold">{selectedAddress.fullName}</p>
              <p className="mt-0.5 text-muted">
                {selectedAddress.line1}
                {selectedAddress.line2 ? `, ${selectedAddress.line2}` : ""}
                <br />
                {selectedAddress.postalCode} {selectedAddress.city},{" "}
                {COUNTRY_LABELS[selectedAddress.countryCode] ?? selectedAddress.countryCode}
              </p>
              {selectedAddress.phone && <p className="mt-0.5 text-muted">{selectedAddress.phone}</p>}
            </div>
            <button
              type="button"
              onClick={() => setEditingAddress(true)}
              className="nxt-focus shrink-0 text-xs font-semibold uppercase tracking-wide underline underline-offset-2 hover:text-muted"
            >
              Modifier
            </button>
            <input type="hidden" name="fullName" value={selectedAddress.fullName} />
            <input type="hidden" name="line1" value={selectedAddress.line1} />
            <input type="hidden" name="line2" value={selectedAddress.line2 ?? ""} />
            <input type="hidden" name="postalCode" value={selectedAddress.postalCode} />
            <input type="hidden" name="city" value={selectedAddress.city} />
            <input type="hidden" name="countryCode" value={selectedAddress.countryCode} />
            <input type="hidden" name="phone" value={selectedAddress.phone ?? ""} />
          </div>
        ) : (
          <>
            {savedAddresses.length > 0 && (
              <div className="mb-4">
                <Label htmlFor="savedAddressPicker">Adresse enregistrée</Label>
                <Select id="savedAddressPicker" value={selectedAddressId} onChange={(e) => setSelectedAddressId(e.target.value)}>
                  {savedAddresses.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.fullName} — {a.line1}, {a.city}
                    </option>
                  ))}
                  <option value="new">+ Nouvelle adresse</option>
                </Select>
              </div>
            )}
            <div key={selectedAddressId} className="grid gap-4">
              <div>
                <Label htmlFor="fullName">Nom complet</Label>
                <Input id="fullName" name="fullName" required defaultValue={selectedAddress?.fullName} />
              </div>
              <div>
                <Label htmlFor="line1">Adresse</Label>
                <Input id="line1" name="line1" required defaultValue={selectedAddress?.line1} />
              </div>
              <div>
                <Label htmlFor="line2">Complément (optionnel)</Label>
                <Input id="line2" name="line2" defaultValue={selectedAddress?.line2 ?? ""} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="postalCode">Code postal</Label>
                  <Input id="postalCode" name="postalCode" required defaultValue={selectedAddress?.postalCode} />
                </div>
                <div>
                  <Label htmlFor="city">Ville</Label>
                  <Input id="city" name="city" required defaultValue={selectedAddress?.city} />
                </div>
              </div>
              <input type="hidden" name="countryCode" value="FR" />
              <p className="text-xs text-muted">Pays : France (NXT ne livre qu&apos;en France métropolitaine).</p>
              <div>
                <Label htmlFor="phone">Téléphone (optionnel)</Label>
                <Input id="phone" name="phone" type="tel" defaultValue={selectedAddress?.phone ?? ""} />
              </div>
            </div>
            {savedAddresses.length > 0 && (
              <button
                type="button"
                onClick={cancelAddressEdit}
                className="nxt-focus mt-3 text-xs font-semibold uppercase tracking-wide text-muted underline underline-offset-2 hover:text-ink"
              >
                Annuler
              </button>
            )}
          </>
        )}
      </section>

      <section>
        <h2 className="mb-3 nxt-display text-base">Livraison</h2>
        <div className="flex flex-col gap-3">
          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-line px-4 py-3 has-[:checked]:border-ink has-[:checked]:bg-bone">
            <span className="flex items-center gap-3 text-sm font-medium">
              <input type="radio" name="shippingMethod" value="standard" defaultChecked className="accent-ink" />
              {`Standard (${standardDelay})`}
            </span>
            <span className="text-sm font-semibold">{standardShippingCents === 0 ? "Gratuit" : formatMoney(standardShippingCents)}</span>
          </label>
          {expressEnabled && (
            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-line px-4 py-3 has-[:checked]:border-ink has-[:checked]:bg-bone">
              <span className="flex items-center gap-3 text-sm font-medium">
                <input type="radio" name="shippingMethod" value="express" className="accent-ink" />
                {`Express (${expressDelay})`}
              </span>
              <span className="text-sm font-semibold">{formatMoney(expressShippingCents)}</span>
            </label>
          )}
        </div>
      </section>

      <label className="flex cursor-pointer items-start gap-2.5 text-xs text-ink/80">
        <input type="checkbox" name="acceptTerms" required className="mt-0.5 size-4 shrink-0 accent-ink" />
        <span>
          J&apos;ai lu et j&apos;accepte les{" "}
          <Link href="/pages/cgv" target="_blank" className="font-medium text-ink underline underline-offset-2">
            conditions générales de vente
          </Link>{" "}
          et j&apos;ai pris connaissance de la{" "}
          <Link href="/pages/confidentialite" target="_blank" className="font-medium text-ink underline underline-offset-2">
            politique de confidentialité
          </Link>
          .
        </span>
      </label>

      {state.error && <p className="text-sm text-danger">{state.error}</p>}

      <Button type="submit" variant="primary" size="lg" disabled={pending} className="w-full">
        {pending ? "Création de la commande…" : "Continuer vers le paiement"}
      </Button>
      <p className="text-center text-xs text-muted">
        Paiement sécurisé par Stripe, vos informations bancaires ne sont jamais stockées par NXT.
      </p>
    </form>
  );
}
