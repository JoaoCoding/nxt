"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createServiceClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/auth/rbac";
import type { HeroSlide } from "@/modules/content/settings";
import { getHeroSlides } from "@/modules/content/settings";

const announcementSchema = z.object({
  enabled: z.boolean(),
  text: z.string().trim().max(160),
  href: z.string().trim().max(300),
});

const slideSchema = z.object({
  eyebrow: z.string().trim().max(80),
  title: z.string().trim().min(1, "Le titre est obligatoire").max(120),
  subtitle: z.string().trim().max(240),
  ctaLabel: z.string().trim().max(40),
  ctaHref: z.string().trim().max(300),
  secondaryLabel: z.string().trim().max(40),
  secondaryHref: z.string().trim().max(300),
  showCountdown: z.boolean(),
});

/** Revalide les pages qui affichent ces contenus. */
function revalidateStorefront() {
  revalidatePath("/", "layout");
  revalidatePath("/admin/content");
}

async function saveSlides(slides: HeroSlide[]) {
  const db = createServiceClient();
  await db.from("settings").upsert({ key: "hero_slides", value: { slides } });
  revalidateStorefront();
}

export async function updateAnnouncementAction(formData: FormData) {
  await requirePermission("content:write");

  const parsed = announcementSchema.safeParse({
    enabled: formData.get("enabled") === "on",
    text: formData.get("text") ?? "",
    href: formData.get("href") ?? "",
  });
  if (!parsed.success) return;

  const db = createServiceClient();
  await db.from("settings").upsert({ key: "announcement", value: parsed.data });
  revalidateStorefront();
}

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
  if (!parsed.success) return;

  const slides = await getHeroSlides();
  await saveSlides(slides.map((s) => (s.id === id ? { ...s, ...parsed.data } : s)));
}

export async function deleteHeroSlideAction(formData: FormData) {
  await requirePermission("content:write");
  const id = String(formData.get("id") ?? "");
  const slides = await getHeroSlides();
  // On garde toujours au moins un slide : un hero vide casserait la home.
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

export async function uploadHeroImageAction(formData: FormData) {
  await requirePermission("content:write");
  const id = String(formData.get("id") ?? "");
  const file = formData.get("file") as File | null;
  if (!id || !file || file.size === 0) return;

  const db = createServiceClient();
  const path = `content/hero/${id}-${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, "-")}`;
  const { error } = await db.storage.from("products").upload(path, file, { contentType: file.type });
  if (error) return;

  const { data: pub } = db.storage.from("products").getPublicUrl(path);
  const slides = await getHeroSlides();
  await saveSlides(slides.map((s) => (s.id === id ? { ...s, imageUrl: pub.publicUrl } : s)));
}
