"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createServiceClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/auth/rbac";
import type {
  Announcement,
  AnnouncementMessage,
  CountdownEvent,
  HeroSlide,
  HomepageProductSection,
  HomepageSectionSource,
  HomepageSettings,
  ImageFocalPoint,
  UniverseBannerSettings,
  UniverseTile,
} from "@/modules/content/settings";
import {
  getAnnouncement,
  getCountdowns,
  getHeroSlides,
  getHomepageSettings,
  getSizeGuides,
  getUniverseTiles,
} from "@/modules/content/settings";

const slideSchema = z.object({
  eyebrow: z.string().trim().max(80),
  title: z.string().trim().min(1).max(120),
  subtitle: z.string().trim().max(240),
  ctaLabel: z.string().trim().max(40),
  ctaHref: z.string().trim().max(300),
  secondaryLabel: z.string().trim().max(40),
  secondaryHref: z.string().trim().max(300),
  countdownId: z.string().trim().max(60),
  showText: z.boolean(),
  overlay: z.number().min(0).max(90),
});

function revalidateStorefront() {
  revalidatePath("/", "layout");
  revalidatePath("/admin/content");
}

/** Renvoie l'admin sur la page Contenus avec un message lisible. */
function back(status: "ok" | string): never {
  redirect(`/admin/content?status=${encodeURIComponent(status)}`);
}

async function saveSlides(slides: HeroSlide[]) {
  const db = createServiceClient();
  await db.from("settings").upsert({ key: "hero_slides", value: { slides } });
  revalidateStorefront();
}

async function saveCountdowns(events: CountdownEvent[]) {
  const db = createServiceClient();
  await db.from("settings").upsert({ key: "countdowns", value: { events } });
  revalidateStorefront();
}

async function saveAnnouncement(announcement: Announcement) {
  const db = createServiceClient();
  await db.from("settings").upsert({ key: "announcement", value: announcement });
  revalidateStorefront();
}

/* ------------------------------------------------------------------ */
/* Bandeau d'annonce — plusieurs messages qui défilent                  */
/* ------------------------------------------------------------------ */

export async function updateAnnouncementSettingsAction(formData: FormData) {
  await requirePermission("content:write");
  const current = await getAnnouncement();

  await saveAnnouncement({
    ...current,
    enabled: formData.get("enabled") === "on",
    rotateSeconds: Math.min(60, Math.max(2, Number(formData.get("rotateSeconds") ?? 5))),
  });
}

export async function addAnnouncementMessageAction() {
  await requirePermission("content:write");
  const current = await getAnnouncement();

  await saveAnnouncement({
    ...current,
    messages: [...current.messages, { id: crypto.randomUUID(), text: "Nouveau message", href: "", code: "" }],
  });
}

export async function updateAnnouncementMessageAction(formData: FormData) {
  await requirePermission("content:write");
  const id = String(formData.get("id") ?? "");
  const text = String(formData.get("text") ?? "").trim().slice(0, 160);
  const href = String(formData.get("href") ?? "").trim().slice(0, 300);
  // Espaces retirés et casse forcée en majuscules : un code promo se colle tel quel dans le panier.
  const code = String(formData.get("code") ?? "").trim().slice(0, 40).toUpperCase();
  if (!id || !text) return;

  const current = await getAnnouncement();
  await saveAnnouncement({
    ...current,
    messages: current.messages.map((m) => (m.id === id ? { ...m, text, href, code } : m)),
  });
}

export async function deleteAnnouncementMessageAction(id: string) {
  await requirePermission("content:write");
  const current = await getAnnouncement();
  await saveAnnouncement({ ...current, messages: current.messages.filter((m) => m.id !== id) });
}

/**
 * L'id et la direction sont passés via `.bind()` : React interdit un `name`
 * sur un bouton qui porte un `formAction` (il s'en sert pour encoder l'action),
 * donc on ne peut pas les faire transiter par le formulaire.
 */
export async function moveAnnouncementMessageAction(id: string, direction: "up" | "down") {
  await requirePermission("content:write");
  const step = direction === "up" ? -1 : 1;

  const current = await getAnnouncement();
  const index = current.messages.findIndex((m) => m.id === id);
  const target = index + step;
  if (index === -1 || target < 0 || target >= current.messages.length) return;

  const messages: AnnouncementMessage[] = [...current.messages];
  [messages[index], messages[target]] = [messages[target], messages[index]];
  await saveAnnouncement({ ...current, messages });
}

/* ------------------------------------------------------------------ */
/* Slides du hero                                                       */
/* ------------------------------------------------------------------ */

export async function addHeroSlideAction() {
  await requirePermission("content:write");
  const slides = await getHeroSlides();

  await saveSlides([
    ...slides,
    {
      id: crypto.randomUUID(),
      eyebrow: "",
      title: "Nouveau slide",
      subtitle: "",
      ctaLabel: "Acheter",
      ctaHref: "/shop",
      secondaryLabel: "",
      secondaryHref: "",
      imageUrl: "/placeholders/hero.svg",
      countdownId: "",
      showText: true,
      overlay: 70,
    },
  ]);
}

export async function updateHeroSlideAction(formData: FormData) {
  await requirePermission("content:write");
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  const parsed = slideSchema.safeParse({
    eyebrow: formData.get("eyebrow") ?? "",
    title: formData.get("title") ?? "",
    subtitle: formData.get("subtitle") ?? "",
    ctaLabel: formData.get("ctaLabel") ?? "",
    ctaHref: formData.get("ctaHref") ?? "",
    secondaryLabel: formData.get("secondaryLabel") ?? "",
    secondaryHref: formData.get("secondaryHref") ?? "",
    countdownId: String(formData.get("countdownId") ?? ""),
    showText: formData.get("showText") === "on",
    overlay: Number(formData.get("overlay") ?? 70),
  });
  if (!parsed.success) back("Titre de slide invalide.");

  const slides = await getHeroSlides();
  await saveSlides(slides.map((s) => (s.id === id ? { ...s, ...parsed.data } : s)));
}

export async function deleteHeroSlideAction(formData: FormData) {
  await requirePermission("content:write");
  const id = String(formData.get("id") ?? "");
  const slides = await getHeroSlides();
  if (slides.length <= 1) return;
  await saveSlides(slides.filter((s) => s.id !== id));
}

export async function moveHeroSlideAction(formData: FormData) {
  await requirePermission("content:write");
  const id = String(formData.get("id") ?? "");
  const direction = formData.get("direction") === "up" ? -1 : 1;

  const slides = await getHeroSlides();
  const index = slides.findIndex((s) => s.id === id);
  const target = index + direction;
  if (index === -1 || target < 0 || target >= slides.length) return;

  const next = [...slides];
  [next[index], next[target]] = [next[target], next[index]];
  await saveSlides(next);
}

/** Enregistre l'URL d'une image (upload direct ou visuel intégré). */
export async function resetHeroImageAction(formData: FormData) {
  await requirePermission("content:write");
  const id = String(formData.get("id") ?? "");
  const imageUrl = String(formData.get("imageUrl") ?? "/placeholders/hero.svg");
  if (!id) return;

  const slides = await getHeroSlides();
  await saveSlides(slides.map((s) => (s.id === id ? { ...s, imageUrl } : s)));
}

/* ------------------------------------------------------------------ */
/* Comptes à rebours personnalisés                                      */
/* ------------------------------------------------------------------ */

export async function addCountdownAction() {
  await requirePermission("content:write");
  const events = await getCountdowns();

  const inTwoWeeks = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
  await saveCountdowns([
    ...events,
    {
      id: crypto.randomUUID(),
      name: "Nouvel événement",
      label: "Offre limitée — fin dans",
      target: inTwoWeeks.toISOString(),
      href: "",
      expiredText: "",
      placement: "none",
      enabled: false,
    },
  ]);
}

export async function updateCountdownAction(formData: FormData) {
  await requirePermission("content:write");
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  const rawDate = String(formData.get("target") ?? "");
  const parsedDate = new Date(rawDate);
  if (Number.isNaN(parsedDate.getTime())) back("Date de fin invalide.");

  const placement = formData.get("placement") === "banner" ? "banner" : "none";

  const events = await getCountdowns();
  await saveCountdowns(
    events.map((e) =>
      e.id === id
        ? {
            ...e,
            name: String(formData.get("name") ?? "").slice(0, 80),
            label: String(formData.get("label") ?? "").slice(0, 120),
            target: parsedDate.toISOString(),
            href: String(formData.get("href") ?? "").slice(0, 300),
            expiredText: String(formData.get("expiredText") ?? "").slice(0, 160),
            placement,
            enabled: formData.get("enabled") === "on",
          }
        : e
    )
  );
}

export async function deleteCountdownAction(id: string) {
  await requirePermission("content:write");
  const events = await getCountdowns();
  await saveCountdowns(events.filter((e) => e.id !== id));

  // Détache l'événement des slides qui y pointaient.
  const slides = await getHeroSlides();
  if (slides.some((s) => s.countdownId === id)) {
    await saveSlides(slides.map((s) => (s.countdownId === id ? { ...s, countdownId: "" } : s)));
  }
}

/* ------------------------------------------------------------------ */
/* Cartes d'univers (Clothing / Nutrition) de l'accueil                 */
/* ------------------------------------------------------------------ */

async function saveTiles(tiles: UniverseTile[]) {
  const db = createServiceClient();
  await db.from("settings").upsert({ key: "universe_tiles", value: { tiles } });
  revalidateStorefront();
}

const FOCAL_POINTS = new Set<ImageFocalPoint>([
  "center",
  "top",
  "bottom",
  "left",
  "right",
  "top-left",
  "top-right",
  "bottom-left",
  "bottom-right",
]);

export async function updateUniverseTileAction(formData: FormData) {
  await requirePermission("content:write");
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  const focalPoint = String(formData.get("focalPoint") ?? "center");

  const tiles = await getUniverseTiles();
  await saveTiles(
    tiles.map((tile) =>
      tile.id === id
        ? {
            ...tile,
            title: String(formData.get("title") ?? "").slice(0, 80),
            subtitle: String(formData.get("subtitle") ?? "").slice(0, 160),
            ctaLabel: String(formData.get("ctaLabel") ?? "").slice(0, 40),
            href: String(formData.get("href") ?? "").slice(0, 300),
            focalPoint: FOCAL_POINTS.has(focalPoint as ImageFocalPoint) ? (focalPoint as ImageFocalPoint) : "center",
            enabled: formData.get("enabled") === "on",
          }
        : tile
    )
  );
}

/** Enregistre l'image d'une carte (upload direct ou visuel intégré). */
export async function setUniverseTileImageAction(formData: FormData) {
  await requirePermission("content:write");
  const id = String(formData.get("id") ?? "");
  const imageUrl = String(formData.get("imageUrl") ?? "");
  if (!id || !imageUrl) return;

  const tiles = await getUniverseTiles();
  await saveTiles(tiles.map((tile) => (tile.id === id ? { ...tile, imageUrl } : tile)));
}

export async function addUniverseTileAction() {
  await requirePermission("content:write");
  const tiles = await getUniverseTiles();
  await saveTiles([
    ...tiles,
    {
      id: crypto.randomUUID(),
      title: "Nouvelle carte",
      subtitle: "",
      ctaLabel: "Découvrir",
      href: "/shop",
      imageUrl: "/placeholders/tile-clothing.svg",
      focalPoint: "center",
      enabled: true,
    },
  ]);
}

export async function deleteUniverseTileAction(id: string) {
  await requirePermission("content:write");
  const tiles = await getUniverseTiles();
  if (tiles.length <= 1) return;
  await saveTiles(tiles.filter((tile) => tile.id !== id));
}

export async function moveUniverseTileAction(id: string, direction: "up" | "down") {
  await requirePermission("content:write");
  const step = direction === "up" ? -1 : 1;
  const tiles = await getUniverseTiles();
  const index = tiles.findIndex((t) => t.id === id);
  const target = index + step;
  if (index === -1 || target < 0 || target >= tiles.length) return;

  const next = [...tiles];
  [next[index], next[target]] = [next[target], next[index]];
  await saveTiles(next);
}

const UNIVERSE_BANNER_STYLES = new Set<UniverseBannerSettings["style"]>(["diagonal", "grid"]);
const UNIVERSE_BANNER_HEIGHTS = new Set<UniverseBannerSettings["height"]>(["compact", "normal", "large"]);

export async function updateUniverseBannerAction(formData: FormData) {
  await requirePermission("content:write");

  const style = String(formData.get("style") ?? "diagonal");
  const height = String(formData.get("height") ?? "normal");

  const db = createServiceClient();
  await db.from("settings").upsert({
    key: "universe_banner",
    value: {
      style: UNIVERSE_BANNER_STYLES.has(style as UniverseBannerSettings["style"]) ? style : "diagonal",
      height: UNIVERSE_BANNER_HEIGHTS.has(height as UniverseBannerSettings["height"]) ? height : "normal",
    },
  });
  revalidateStorefront();
}

/* ------------------------------------------------------------------ */
/* Sections de la page d'accueil — liste ajoutable/supprimable          */
/* ------------------------------------------------------------------ */

async function saveHomepage(patch: Partial<HomepageSettings>) {
  const current = await getHomepageSettings();
  const db = createServiceClient();
  await db.from("settings").upsert({ key: "homepage_sections", value: { ...current, ...patch } });
  revalidateStorefront();
}

const sectionStr = (formData: FormData, name: string, fallback: string, max: number) =>
  String(formData.get(name) ?? fallback).slice(0, max);

function sectionSource(formData: FormData, fallback: HomepageSectionSource): HomepageSectionSource {
  const raw = String(formData.get("source") ?? fallback);
  return raw === "all" || raw === "clothing" || raw === "nutrition" || raw === "category" || raw === "collection"
    ? raw
    : fallback;
}

export async function addHomepageSectionAction() {
  await requirePermission("content:write");
  const current = await getHomepageSettings();
  const section: HomepageProductSection = {
    id: crypto.randomUUID(),
    enabled: true,
    title: "Nouvelle section",
    description: "",
    limit: 8,
    source: "all",
    sourceSlug: "",
    href: "/shop",
    hrefLabel: "Voir tout",
  };
  await saveHomepage({ sections: [...current.sections, section] });
}

export async function updateHomepageSectionAction(formData: FormData) {
  await requirePermission("content:write");
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  const current = await getHomepageSettings();

  const raw = Number(formData.get("limit"));
  const limit = Number.isFinite(raw) && raw > 0 ? Math.min(24, Math.round(raw)) : 8;

  await saveHomepage({
    sections: current.sections.map((section) =>
      section.id === id
        ? {
            ...section,
            enabled: formData.get("enabled") === "on",
            title: sectionStr(formData, "title", section.title, 80),
            description: sectionStr(formData, "description", section.description, 160),
            limit,
            source: sectionSource(formData, section.source),
            sourceSlug: sectionStr(formData, "sourceSlug", section.sourceSlug, 120).trim(),
            href: sectionStr(formData, "href", section.href, 300),
            hrefLabel: sectionStr(formData, "hrefLabel", section.hrefLabel, 40),
          }
        : section
    ),
  });
}

export async function deleteHomepageSectionAction(id: string) {
  await requirePermission("content:write");
  const current = await getHomepageSettings();
  await saveHomepage({ sections: current.sections.filter((section) => section.id !== id) });
}

export async function moveHomepageSectionAction(id: string, direction: "up" | "down") {
  await requirePermission("content:write");
  const current = await getHomepageSettings();
  const step = direction === "up" ? -1 : 1;
  const index = current.sections.findIndex((section) => section.id === id);
  const target = index + step;
  if (index === -1 || target < 0 || target >= current.sections.length) return;

  const next = [...current.sections];
  [next[index], next[target]] = [next[target], next[index]];
  await saveHomepage({ sections: next });
}

/* ------------------------------------------------------------------ */
/* Catalogue vide et bloc « Rejoins le mouvement »                      */
/* ------------------------------------------------------------------ */

export async function updateHomepageEmptyStateAction(formData: FormData) {
  await requirePermission("content:write");
  const current = await getHomepageSettings();
  const str = (name: string, fallback: string, max: number) => sectionStr(formData, name, fallback, max);

  await saveHomepage({
    emptyState: {
      title: str("emptyTitle", current.emptyState.title, 80),
      description: str("emptyDescription", current.emptyState.description, 300),
      primaryLabel: str("emptyPrimaryLabel", current.emptyState.primaryLabel, 40),
      primaryHref: str("emptyPrimaryHref", current.emptyState.primaryHref, 300),
      secondaryLabel: str("emptySecondaryLabel", current.emptyState.secondaryLabel, 40),
      secondaryHref: str("emptySecondaryHref", current.emptyState.secondaryHref, 300),
    },
  });
}

export async function updateHomepageMembersCtaAction(formData: FormData) {
  await requirePermission("content:write");
  const current = await getHomepageSettings();
  const str = (name: string, fallback: string, max: number) => sectionStr(formData, name, fallback, max);

  await saveHomepage({
    membersCta: {
      enabled: formData.get("membersCtaEnabled") === "on",
      title: str("membersCtaTitle", current.membersCta.title, 80),
      description: str("membersCtaDescription", current.membersCta.description, 200),
      buttonLabel: str("membersCtaButtonLabel", current.membersCta.buttonLabel, 40),
      buttonHref: str("membersCtaButtonHref", current.membersCta.buttonHref, 300),
    },
  });
}

/* ------------------------------------------------------------------ */
/* Guides des tailles / des portions                                    */
/* ------------------------------------------------------------------ */

export async function updateSizeGuideAction(kind: "clothing" | "nutrition", formData: FormData) {
  await requirePermission("content:write");
  const current = await getSizeGuides();

  const db = createServiceClient();
  await db.from("settings").upsert({
    key: "size_guides",
    value: {
      ...current,
      [kind]: {
        title: sectionStr(formData, "title", current[kind].title, 80),
        intro: sectionStr(formData, "intro", current[kind].intro, 300),
        rows: sectionStr(formData, "rows", current[kind].rows, 4000),
      },
    },
  });
  revalidateStorefront();
}
