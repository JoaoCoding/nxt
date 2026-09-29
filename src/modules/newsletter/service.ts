import "server-only";

import { createServiceClient } from "@/lib/supabase/server";
import { createPersonalWelcomeDiscount } from "./discount";

/**
 * Inscrits à la newsletter, stockés dans la table `settings` (clé/valeur
 * jsonb), comme les inscriptions « préviens-moi au restock » (cf.
 * modules/restock/service.ts) : ce projet n'a accès qu'à l'API PostgREST, pas
 * de connexion Postgres directe pour créer une table dédiée. À migrer vers
 * une vraie table si le volume devient important.
 *
 * `subscribedAt` sert de preuve du consentement (date et fait de
 * l'inscription), utile en cas de contrôle RGPD. `discountCode` est le code
 * personnel créé pour cet email (cf. ./discount.ts) : chaque inscrit a le
 * sien, à usage unique.
 */
const SETTINGS_KEY = "newsletter_subscribers";
const MAX_SUBSCRIBERS = 50_000;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type NewsletterSubscriber = { email: string; subscribedAt: string; discountCode: string };

async function readAll(): Promise<NewsletterSubscriber[]> {
  const db = createServiceClient();
  const { data } = await db.from("settings").select("value").eq("key", SETTINGS_KEY).maybeSingle();
  return (data?.value as { subscribers?: NewsletterSubscriber[] } | null)?.subscribers ?? [];
}

async function writeAll(subscribers: NewsletterSubscriber[]) {
  const db = createServiceClient();
  await db.from("settings").upsert({ key: SETTINGS_KEY, value: { subscribers } });
}

export async function addNewsletterSubscriber(
  email: string
): Promise<{ error?: string; alreadySubscribed?: boolean; code?: string }> {
  const trimmed = email.trim().toLowerCase();
  if (!EMAIL_RE.test(trimmed)) return { error: "Adresse email invalide." };

  const subscribers = await readAll();
  const existing = subscribers.find((s) => s.email === trimmed);
  if (existing) {
    // Réparation à la volée d'un inscrit enregistré avant l'introduction des
    // codes personnels (aucun `discountCode` stocké à l'époque).
    if (!existing.discountCode) {
      existing.discountCode = await createPersonalWelcomeDiscount(trimmed);
      await writeAll(subscribers);
    }
    return { alreadySubscribed: true, code: existing.discountCode };
  }
  if (subscribers.length >= MAX_SUBSCRIBERS) return { error: "Inscriptions temporairement complètes, réessayez plus tard." };

  const code = await createPersonalWelcomeDiscount(trimmed);
  subscribers.push({ email: trimmed, subscribedAt: new Date().toISOString(), discountCode: code });
  await writeAll(subscribers);
  return { code };
}

/** Utilisé par le lien de désinscription des emails. */
export async function removeNewsletterSubscriber(email: string): Promise<boolean> {
  const trimmed = email.trim().toLowerCase();
  const subscribers = await readAll();
  const next = subscribers.filter((s) => s.email !== trimmed);
  if (next.length === subscribers.length) return false;
  await writeAll(next);
  return true;
}

/**
 * À qui appartient ce code personnel, s'il en est un — utilisé à la commande
 * pour vérifier qu'un code de bienvenue n'est utilisé que par l'email auquel
 * il a été envoyé (cf. modules/checkout/actions.ts). `null` pour un code qui
 * n'est pas un code de newsletter (codes créés depuis Admin → Promotions,
 * qui restent partagés).
 */
export async function getNewsletterCodeOwner(code: string): Promise<string | null> {
  const normalized = code.trim().toUpperCase();
  const subscribers = await readAll();
  return subscribers.find((s) => s.discountCode.toUpperCase() === normalized)?.email ?? null;
}
