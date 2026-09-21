"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createServiceClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/auth/rbac";
import type { Announcement, AnnouncementMessage, HeroSlide } from "@/modules/content/settings";
import { getAnnouncement, getHeroSlides } from "@/modules/content/settings";

const slideSchema = z.object({
  eyebrow: z.string().trim().max(80),
  title: z.string().trim().min(1).max(120),
  subtitle: z.string().trim().max(240),
  ctaLabel: z.string().trim().max(40),
  ctaHref: z.string().trim().max(300),
  secondaryLabel: z.string().trim().max(40),
  secondaryHref: z.string().trim().max(300),
  showCountdown: z.boolean(),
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
    messages: [...current.messages, { id: crypto.randomUUID(), text: "Nouveau message", href: "" }],
  });
}

export async function updateAnnouncementMessageAction(formData: FormData) {
  await requirePermission("content:write");
  const id = String(formData.get("id") ?? "");
  const text = String(formData.get("text") ?? "").trim().slice(0, 160);
  const href = String(formData.get("href") ?? "").trim().slice(0, 300);
  if (!id || !text) return;

  const current = await getAnnouncement();
  await saveAnnouncement({
    ...current,
    messages: current.messages.map((m) => (m.id === id ? { ...m, text, href } : m)),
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
      showCountdown: false,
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
    showCountdown: formData.get("showCountdown") === "on",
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

/**
 * Upload de l'image d'un slide. Les erreurs sont renvoyées à l'écran :
 * un échec silencieux donnait l'impression que le bouton ne marchait pas.
 */
export async function uploadHeroImageAction(formData: FormData) {
  await requirePermission("content:write");
  const id = String(formData.get("id") ?? "");
  const file = formData.get("file") as File | null;

  if (!id) back("Slide introuvable.");
  if (!file || file.size === 0) back("Aucun fichier sélectionné.");
  if (!file.type.startsWith("image/")) back("Le fichier doit être une image.");
  if (file.size > 10 * 1024 * 1024) back("Image trop lourde (10 Mo maximum).");

  const db = createServiceClient();
  const path = `content/hero/${id}-${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, "-")}`;
  const { error } = await db.storage.from("products").upload(path, file, { contentType: file.type });

  if (error) {
    back(
      error.message.toLowerCase().includes("not found")
        ? "Bucket de stockage « products » absent — exécutez la migration supabase/migrations/0005_storage.sql."
        : `Upload impossible : ${error.message}`
    );
  }

  const { data: pub } = db.storage.from("products").getPublicUrl(path);
  const slides = await getHeroSlides();
  await saveSlides(slides.map((s) => (s.id === id ? { ...s, imageUrl: pub.publicUrl } : s)));
  back("ok");
}

/** Permet de revenir à un visuel intégré sans passer par un upload. */
export async function resetHeroImageAction(formData: FormData) {
  await requirePermission("content:write");
  const id = String(formData.get("id") ?? "");
  const imageUrl = String(formData.get("imageUrl") ?? "/placeholders/hero.svg");
  if (!id) return;

  const slides = await getHeroSlides();
  await saveSlides(slides.map((s) => (s.id === id ? { ...s, imageUrl } : s)));
}
