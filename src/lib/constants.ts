export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
export const SITE_NAME = process.env.NEXT_PUBLIC_SITE_NAME ?? "NXT";
export const SITE_TAGLINE = "More than sport.";
/**
 * Variable d'environnement NUTRITION_ENABLED=false : retire la nutrition du site
 * déployé (utile en prod) tout en la gardant dans le code et en local. Prioritaire
 * sur l'interrupteur de l'admin. Sert aussi aux textes statiques (méta, CGV…).
 */
export const NUTRITION_FORCED_OFF = process.env.NUTRITION_ENABLED === "false";

export const SITE_DESCRIPTION = NUTRITION_FORCED_OFF
  ? "NXT : vêtements techniques et essentiels lifestyle pensés pour ceux qui progressent."
  : "NXT réunit apparel et nutrition sportive dans une seule marque de performance. Vêtements techniques, essentiels lifestyle et compléments pensés pour ceux qui progressent.";

export const DISCOUNT_COOKIE = "nxt_discount_code";

/**
 * Pourcentage de la remise offerte à l'inscription à la newsletter (popup du
 * site). Chaque inscrit reçoit son propre code, généré et enregistré dans la
 * table `discounts` à l'inscription (cf. modules/newsletter/discount.ts) —
 * pas de code partagé.
 */
export const NEWSLETTER_DISCOUNT_PERCENT = 10;

export const SOCIAL_LINKS = {
  instagram: "https://instagram.com/nxt",
  tiktok: "https://tiktok.com/@nxt",
} as const;

/**
 * Programme de fidélité à paliers (cf. modules/loyalty) : chaque euro dépensé
 * (hors livraison, après remise, arrondi au supérieur) rapporte 2 XP, cumulée à
 * vie. Atteindre un palier offre une carte cadeau (code de réduction personnel,
 * à usage unique, généré une seule fois) et peut débloquer des avantages
 * appliqués automatiquement au panier.
 * `giftCardCents` : valeur de la carte cadeau du palier (0 = aucune).
 * `freeShippingFromCents` : seuil de livraison offerte du palier (0 = toujours
 * offerte), le plus bas entre celui-ci et celui de la boutique s'applique.
 */
export const LOYALTY_XP_PER_EURO = 2;
export type LoyaltyTier = {
  id: string;
  name: string;
  minXp: number;
  giftCardCents: number;
  freeShippingFromCents: number | null;
};
export const LOYALTY_TIERS: readonly LoyaltyTier[] = [
  { id: "rookie", name: "Rookie", minXp: 0, giftCardCents: 0, freeShippingFromCents: null },
  { id: "athlete", name: "Athlète", minXp: 400, giftCardCents: 500, freeShippingFromCents: null },
  { id: "elite", name: "Élite", minXp: 1000, giftCardCents: 1000, freeShippingFromCents: null },
  { id: "legend", name: "Légende", minXp: 2000, giftCardCents: 2500, freeShippingFromCents: 5000 },
];
