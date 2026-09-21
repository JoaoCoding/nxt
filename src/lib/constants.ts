export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
export const SITE_NAME = process.env.NEXT_PUBLIC_SITE_NAME ?? "NXT";
export const SITE_TAGLINE = "More than clothes.";
export const SITE_DESCRIPTION =
  "NXT réunit apparel et nutrition sportive dans une seule marque de performance. Vêtements techniques, essentiels lifestyle et compléments pensés pour ceux qui progressent.";

export const NAV_LINKS = [
  { label: "Shop", href: "/shop" },
  { label: "New", href: "/new" },
  { label: "Collections", href: "/collections" },
  { label: "Performance", href: "/performance" },
  { label: "About", href: "/about" },
] as const;

export const DISCOUNT_COOKIE = "nxt_discount_code";

export const SOCIAL_LINKS = {
  instagram: "https://instagram.com/nxt",
  tiktok: "https://tiktok.com/@nxt",
} as const;
