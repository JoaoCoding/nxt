import "server-only";

import { createServiceClient } from "@/lib/supabase/server";

/**
 * Contenus éditables de la vitrine, stockés dans la table `settings`
 * (clé/valeur jsonb) — pas de nouvelle table : ces contenus sont peu nombreux,
 * lus à chaque page et modifiés depuis l'admin.
 */

export type Announcement = {
  enabled: boolean;
  text: string;
  href: string;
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
  text: "Livraison offerte dès 70 € — retours sous 30 jours",
  href: "",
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

export async function getAnnouncement(): Promise<Announcement> {
  const db = createServiceClient();
  const { data } = await db.from("settings").select("value").eq("key", "announcement").maybeSingle();
  if (!data?.value) return DEFAULT_ANNOUNCEMENT;
  return { ...DEFAULT_ANNOUNCEMENT, ...(data.value as Partial<Announcement>) };
}

export async function getHeroSlides(): Promise<HeroSlide[]> {
  const db = createServiceClient();
  const { data } = await db.from("settings").select("value").eq("key", "hero_slides").maybeSingle();
  const slides = (data?.value as { slides?: HeroSlide[] } | null)?.slides;
  if (!slides || slides.length === 0) return DEFAULT_HERO_SLIDES;
  return slides;
}
