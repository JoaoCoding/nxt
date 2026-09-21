import { createServiceClient, createSessionClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { addAddressAction, deleteAddressAction } from "@/modules/customers/addresses";

export default async function AddressesPage() {
  const session = await createSessionClient();
  const {
    data: { user },
  } = await session.auth.getUser();

  const db = createServiceClient();
  const { data: addresses } = await db.from("addresses").select("*").eq("customer_id", user!.id).order("created_at", { ascending: false });

  return (
    <div>
      <h1 className="mb-8 font-display text-3xl font-black tracking-tight">Mes adresses</h1>

      <div className="grid gap-8 md:grid-cols-2">
        <div className="flex flex-col gap-3">
          {(addresses ?? []).map((address) => (
            <div key={address.id} className="rounded-xl border border-line p-4 text-sm">
              <p className="font-semibold">{address.full_name}</p>
              <p className="text-muted">
                {address.line1}
                {address.line2 ? `, ${address.line2}` : ""}
                <br />
                {address.postal_code} {address.city}, {address.country_code}
              </p>
              <form action={deleteAddressAction} className="mt-2">
                <input type="hidden" name="addressId" value={address.id} />
                <button type="submit" className="text-xs font-semibold uppercase text-muted hover:text-danger">
                  Supprimer
                </button>
              </form>
            </div>
          ))}
          {(addresses ?? []).length === 0 && <p className="text-sm text-muted">Aucune adresse enregistrée.</p>}
        </div>

        <form action={addAddressAction} className="flex flex-col gap-4 rounded-2xl border border-line p-6">
          <h2 className="font-display text-lg font-bold uppercase tracking-tight">Ajouter une adresse</h2>
          <div>
            <Label htmlFor="fullName">Nom complet</Label>
            <Input id="fullName" name="fullName" required />
          </div>
          <div>
            <Label htmlFor="line1">Adresse</Label>
            <Input id="line1" name="line1" required />
          </div>
          <div>
            <Label htmlFor="line2">Complément</Label>
            <Input id="line2" name="line2" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="postalCode">Code postal</Label>
              <Input id="postalCode" name="postalCode" required />
            </div>
            <div>
              <Label htmlFor="city">Ville</Label>
              <Input id="city" name="city" required />
            </div>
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
            <Label htmlFor="phone">Téléphone</Label>
            <Input id="phone" name="phone" />
          </div>
          <Button type="submit">Ajouter</Button>
        </form>
      </div>
    </div>
  );
}
