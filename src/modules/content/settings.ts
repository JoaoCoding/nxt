import "server-only";

import { createServiceClient } from "@/lib/supabase/server";

/**
 * Contenus éditables de la vitrine, stockés dans la table `settings`
 * (clé/valeur jsonb) — pas de nouvelle table : ces contenus sont peu nombreux,
 * lus à chaque page et modifiés depuis l'admin.
 */

export type AnnouncementMessage = {
  id: string;
  text: string;
  href: string;
};

export type Announcement = {
  enabled: boolean;
  rotateSeconds: number;
  messages: AnnouncementMessage[];
};

export type HeroSlide = {
  id: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaHref: string;
  secondaryLabel: string;
  secondaryHref: string;
  imageUrl: string;
  showCountdown: boolean;
};

export const DEFAULT_ANNOUNCEMENT: Announcement = {
  enabled: true,
  rotateSeconds: 5,
  messages: [
    { id: "default-1", text: "Livraison offerte dès 70 € — retours sous 30 jours", href: "" },
  ],
};

export const DEFAULT_HERO_SLIDES: HeroSlide[] = [
  {
    id: "default",
    eyebrow: "Nouveau drop — Archive 001",
    title: "More than clothes.",
    subtitle: "Apparel technique et nutrition de performance, pensés pour ceux qui progressent.",
    ctaLabel: "Acheter",
    ctaHref: "/shop/clothing",
    secondaryLabel: "Nutrition",
    secondaryHref: "/performance",
    imageUrl: "/placeholders/hero.svg",
    showCountdown: true,
  },
];

/** Ancien format : un seul message stocké à plat ({ text, href }). */
type LegacyAnnouncement = { enabled?: boolean; text?: string; href?: string };

export async function getAnnouncement(): Promise<Announcement> {
  const db = createServiceClient();
  const { data } = await db.from("settings").select("value").eq("key", "announcement").maybeSingle();
  const value = data?.value as (Partial<Announcement> & LegacyAnnouncement) | null;
  if (!value) return DEFAULT_ANNOUNCEMENT;

  // Migration transparente de l'ancien format vers la liste de messages.
  const messages =
    value.messages ??
    (value.text ? [{ id: "legacy", text: value.text, href: value.href ?? "" }] : DEFAULT_ANNOUNCEMENT.messages);

  return {
    enabled: value.enabled ?? true,
    rotateSeconds: value.rotateSeconds ?? DEFAULT_ANNOUNCEMENT.rotateSeconds,
    messages: messages.filter((m) => m.text.trim().length > 0),
  };
}

export async function getHeroSlides(): Promise<HeroSlide[]> {
  const db = createServiceClient();
  const { data } = await db.from("settings").select("value").eq("key", "hero_slides").maybeSingle();
  const slides = (data?.value as { slides?: HeroSlide[] } | null)?.slides;
  if (!slides || slides.length === 0) return DEFAULT_HERO_SLIDES;
  return slides;
}

/** Paramètres de livraison — pilotés depuis Admin → Livraison. */
export type ShippingSettings = {
  standardCents: number;
  standardDelay: string;
  expressEnabled: boolean;
  expressCents: number;
  expressDelay: string;
  freeThresholdCents: number;
  carriers: string[];
  returnsPolicy: string;
};

export const DEFAULT_SHIPPING: ShippingSettings = {
  standardCents: 490,
  standardDelay: "2 à 5 jours ouvrés",
  expressEnabled: true,
  expressCents: 990,
  expressDelay: "1 à 2 jours ouvrés",
  freeThresholdCents: 7000,
  carriers: ["Colissimo", "Mondial Relay", "Chronopost"],
  returnsPolicy: "Retours acceptés sous 30 jours, frais de retour à la charge du client.",
};

export async function getShippingSettings(): Promise<ShippingSettings> {
  const db = createServiceClient();
  const { data } = await db.from("settings").select("value").eq("key", "shipping").maybeSingle();

  if (data?.value) {
    return { ...DEFAULT_SHIPPING, ...(data.value as Partial<ShippingSettings>) };
  }

  // Reprise des anciennes valeurs saisies dans Paramètres avant que
  // la section Livraison n'existe.
  const { data: legacy } = await db.from("settings").select("value").eq("key", "store").maybeSingle();
  const store = (legacy?.value ?? {}) as Record<string, number>;
  return {
    ...DEFAULT_SHIPPING,
    standardCents: store.standard_shipping_cents ?? DEFAULT_SHIPPING.standardCents,
    expressCents: store.express_shipping_cents ?? DEFAULT_SHIPPING.expressCents,
    freeThresholdCents: store.free_shipping_threshold_cents ?? DEFAULT_SHIPPING.freeThresholdCents,
  };
}
