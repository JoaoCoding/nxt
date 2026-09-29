import "server-only";

import { createServiceClient } from "@/lib/supabase/server";

export type SavedShippingAddress = {
  id: string;
  fullName: string;
  line1: string;
  line2: string | null;
  city: string;
  postalCode: string;
  countryCode: string;
  phone: string | null;
};

export type CheckoutProfile = {
  email: string;
  /** L'adresse par défaut (ou la plus récente) arrive en tête. */
  addresses: SavedShippingAddress[];
};

/**
 * Email et adresses de livraison connus d'un client déjà inscrit, pour éviter
 * de les redemander au paiement : le formulaire les affiche en résumé, avec
 * un bouton « Modifier » plutôt que des champs vides à remplir à nouveau.
 */
export async function getCheckoutProfile(customerId: string): Promise<CheckoutProfile | null> {
  const db = createServiceClient();
  const [{ data: customer }, { data: addresses }] = await Promise.all([
    db.from("customers").select("email").eq("id", customerId).maybeSingle(),
    db
      .from("addresses")
      .select("id, full_name, line1, line2, city, postal_code, country_code, phone")
      .eq("customer_id", customerId)
      .eq("type", "shipping")
      .order("is_default", { ascending: false })
      .order("created_at", { ascending: false }),
  ]);

  if (!customer) return null;

  return {
    email: customer.email,
    addresses: (addresses ?? []).map((address) => ({
      id: address.id,
      fullName: address.full_name,
      line1: address.line1,
      line2: address.line2,
      city: address.city,
      postalCode: address.postal_code,
      countryCode: address.country_code,
      phone: address.phone,
    })),
  };
}
