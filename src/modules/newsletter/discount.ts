import "server-only";

import { createServiceClient } from "@/lib/supabase/server";
import { NEWSLETTER_DISCOUNT_PERCENT } from "@/lib/constants";
import { registerAutoDiscount } from "@/modules/admin/promotions/auto";

const CODE_PREFIX = "BIENVENUE-";
// Sans caractères ambigus (pas de 0/O, 1/I/L) pour un code facile à recopier depuis un email.
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

function randomSuffix(length = 6): string {
  let out = "";
  for (let i = 0; i < length; i++) out += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
  return out;
}

/**
 * Crée un code de réduction personnel pour un inscrit à la newsletter :
 * `usage_limit: 1` le rend utilisable une seule fois au total (et non par
 * client), donc y compris pour un client non connecté. L'email auquel il a
 * été envoyé est vérifié séparément à la commande (cf.
 * modules/checkout/actions.ts + getNewsletterCodeOwner) : la combinaison des
 * deux rend le code à la fois personnel et à usage unique.
 */
export async function createPersonalWelcomeDiscount(email: string): Promise<string> {
  const db = createServiceClient();

  for (let attempt = 0; attempt < 5; attempt++) {
    const code = `${CODE_PREFIX}${randomSuffix()}`;
    const { data, error } = await db
      .from("discounts")
      .insert({
        code,
        type: "percentage",
        percentage: NEWSLETTER_DISCOUNT_PERCENT,
        min_subtotal_cents: 0,
        applies_to: "all",
        usage_limit: 1,
        usage_limit_per_customer: 1,
        is_active: true,
      })
      .select("id")
      .single();
    if (!error && data) {
      // Marqué "automatique" pour qu'Admin → Promotions le distingue des codes
      // créés à la main, avec l'email pour qui il a été généré.
      await registerAutoDiscount(data.id, { source: "newsletter", note: email });
      return code;
    }
    // `code` est unique en base : une collision (improbable) fait échouer
    // l'insertion, on retente simplement avec un nouveau suffixe.
  }

  throw new Error("Impossible de générer un code promo unique.");
}
