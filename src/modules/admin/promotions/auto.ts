import "server-only";

import { createServiceClient } from "@/lib/supabase/server";

/**
 * Marque les codes promo créés automatiquement par le site (ex. code de
 * bienvenue newsletter), pour les distinguer de ceux créés à la main depuis
 * Admin → Promotions. Stocké dans `settings` (clé/valeur), comme les autres
 * données qui n'ont pas leur propre table (cf. modules/newsletter/service.ts) :
 * un identifiant de code promo n'a pas besoin d'une table dédiée pour un si
 * petit volume, et ce projet n'a accès qu'à l'API PostgREST, pas à une
 * connexion Postgres directe pour ajouter une colonne à `discounts`.
 */
const SETTINGS_KEY = "auto_discounts";

export type AutoDiscountInfo = { source: string; note?: string; createdAt: string };

async function readAll(): Promise<Record<string, AutoDiscountInfo>> {
  const db = createServiceClient();
  const { data } = await db.from("settings").select("value").eq("key", SETTINGS_KEY).maybeSingle();
  return (data?.value as Record<string, AutoDiscountInfo> | null) ?? {};
}

export async function registerAutoDiscount(discountId: string, info: Omit<AutoDiscountInfo, "createdAt">): Promise<void> {
  const db = createServiceClient();
  const all = await readAll();
  all[discountId] = { ...info, createdAt: new Date().toISOString() };
  await db.from("settings").upsert({ key: SETTINGS_KEY, value: all });
}

export async function getAutoDiscountsMap(): Promise<Record<string, AutoDiscountInfo>> {
  return readAll();
}
