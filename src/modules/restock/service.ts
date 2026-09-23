import "server-only";

import { createServiceClient } from "@/lib/supabase/server";
import { getResendClient, EMAIL_FROM } from "@/lib/email/resend";
import { SITE_NAME, SITE_URL } from "@/lib/constants";

/**
 * Inscriptions « préviens-moi au restock », par variante. Stockées dans la
 * table `settings` (clé/valeur générique) plutôt qu'une table dédiée : ce
 * projet n'a accès qu'à l'API PostgREST (pas de connexion Postgres directe
 * ni de jeton d'API de gestion Supabase), qui ne permet pas de créer de
 * nouvelle table. Suffisant pour le volume visé ; à migrer vers une vraie
 * table si le volume d'inscriptions devient important.
 */
const SETTINGS_KEY = "restock_subscriptions";
const MAX_SUBSCRIBERS_PER_VARIANT = 1000;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function readAll(): Promise<Record<string, string[]>> {
  const db = createServiceClient();
  const { data } = await db.from("settings").select("value").eq("key", SETTINGS_KEY).maybeSingle();
  return { ...((data?.value as Record<string, string[]> | null) ?? {}) };
}

async function writeAll(value: Record<string, string[]>) {
  const db = createServiceClient();
  await db.from("settings").upsert({ key: SETTINGS_KEY, value });
}

export async function getRestockSubscribers(variantId: string): Promise<string[]> {
  const all = await readAll();
  return all[variantId] ?? [];
}

export async function addRestockSubscriber(variantId: string, email: string): Promise<{ error?: string }> {
  const trimmed = email.trim().toLowerCase();
  if (!EMAIL_RE.test(trimmed)) return { error: "Adresse email invalide." };

  const all = await readAll();
  const list = all[variantId] ?? [];
  if (list.includes(trimmed)) return {};
  if (list.length >= MAX_SUBSCRIBERS_PER_VARIANT) return { error: "Trop d'inscriptions pour cet article." };

  all[variantId] = [...list, trimmed];
  await writeAll(all);
  return {};
}

async function clearRestockSubscribers(variantId: string): Promise<void> {
  const all = await readAll();
  if (!(variantId in all)) return;
  delete all[variantId];
  await writeAll(all);
}

/**
 * Prévient les inscrits qu'une variante est de nouveau en stock, puis vide
 * la liste. Appelée directement depuis l'action admin qui remonte le stock
 * (pas via lib/events.ts : le bus d'événements en mémoire n'est pas fiable
 * entre le contexte d'instrumentation et celui d'une Server Action sous
 * Turbopack en dev — un appel de fonction ordinaire l'est).
 */
export async function notifyRestockSubscribers(variantId: string): Promise<void> {
  const subscribers = await getRestockSubscribers(variantId);
  if (subscribers.length === 0) return;

  const db = createServiceClient();
  const { data: variant } = await db
    .from("product_variants")
    .select("title, products(name, slug)")
    .eq("id", variantId)
    .maybeSingle();
  // cf. note sur les relations imbriquées dans modules/catalog/queries.ts.
  const productRaw = (variant as unknown as { products: { name: string; slug: string } | { name: string; slug: string }[] | null })
    ?.products;
  const product = Array.isArray(productRaw) ? productRaw[0] : productRaw;
  if (!product) return;

  const productName = variant?.title ? `${product.name} — ${variant.title}` : product.name;
  const url = `${SITE_URL}/products/${product.slug}`;

  const resend = getResendClient();
  if (resend) {
    // Fire-and-forget par destinataire : un email en échec ne doit pas
    // empêcher les suivants de partir.
    await Promise.allSettled(
      subscribers.map((email) =>
        resend.emails.send({
          from: EMAIL_FROM,
          to: email,
          subject: `De retour en stock — ${productName}`,
          html: `<p>${productName} est de nouveau disponible.</p><p><a href="${url}">Voir le produit sur ${SITE_NAME}</a></p>`,
        })
      )
    );
  }

  await clearRestockSubscribers(variantId);
}
