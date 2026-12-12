import "server-only";

import { createServiceClient } from "@/lib/supabase/server";
import type { Announcement, HeroSlide } from "./settings";
import { isNutritionHref } from "./settings";

/**
 * Filtrage des contenus éditables (bannière, hero) quand la nutrition est masquée.
 * Rien n'est modifié en base : on retire seulement ce qui parle de nutrition, ou
 * qui promeut un code promo réservé à des produits de nutrition.
 */

const NUTRITION_TEXT = /nutrition|compl[ée]ment|whey|cr[ée]atine|pre-?workout|prot[ée]ine/i;

/** Codes promo dont tous les produits éligibles sont de la nutrition (ex. -15 % sur les compléments). */
export async function getNutritionOnlyDiscountCodes(): Promise<Set<string>> {
  const db = createServiceClient();
  const [{ data: discounts }, { data: nutritionProducts }] = await Promise.all([
    db.from("discounts").select("id, code, applies_to").neq("applies_to", "all"),
    db.from("products").select("id").eq("kind", "nutrition"),
  ]);
  const nutritionIds = new Set((nutritionProducts ?? []).map((p) => p.id));
  const codes = new Set<string>();

  for (const discount of discounts ?? []) {
    let productIds: string[] = [];
    if (discount.applies_to === "products") {
      const { data } = await db.from("discount_products").select("product_id").eq("discount_id", discount.id);
      productIds = (data ?? []).map((r) => r.product_id);
    } else if (discount.applies_to === "collections") {
      const { data: links } = await db.from("discount_collections").select("collection_id").eq("discount_id", discount.id);
      const collectionIds = (links ?? []).map((r) => r.collection_id);
      if (collectionIds.length > 0) {
        const { data } = await db.from("collection_products").select("product_id").in("collection_id", collectionIds);
        productIds = (data ?? []).map((r) => r.product_id);
      }
    }
    if (productIds.length > 0 && productIds.every((id) => nutritionIds.has(id))) codes.add(discount.code.toUpperCase());
  }
  return codes;
}

function mentionsNutrition(texts: string[], codes: Set<string>): boolean {
  return texts.some((t) => NUTRITION_TEXT.test(t) || [...codes].some((code) => t.toUpperCase().includes(code)));
}

export async function stripNutritionFromAnnouncement(announcement: Announcement): Promise<Announcement> {
  const codes = await getNutritionOnlyDiscountCodes();
  return {
    ...announcement,
    messages: announcement.messages.filter(
      (m) => !(isNutritionHref(m.href) || codes.has(m.code.trim().toUpperCase()) || mentionsNutrition([m.text], codes))
    ),
  };
}

export async function stripNutritionFromHeroSlides(slides: HeroSlide[]): Promise<HeroSlide[]> {
  const codes = await getNutritionOnlyDiscountCodes();
  return slides.filter(
    (s) =>
      !(
        isNutritionHref(s.ctaHref) ||
        isNutritionHref(s.secondaryHref) ||
        mentionsNutrition([s.title, s.eyebrow, s.subtitle, s.ctaLabel, s.secondaryLabel], codes)
      )
  );
}
