export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
export const SITE_NAME = process.env.NEXT_PUBLIC_SITE_NAME ?? "NXT";
export const SITE_TAGLINE = "More than clothes.";
export const SITE_DESCRIPTION =
  "NXT réunit apparel et nutrition sportive dans une seule marque de performance. Vêtements techniques, essentiels lifestyle et compléments pensés pour ceux qui progressent.";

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
