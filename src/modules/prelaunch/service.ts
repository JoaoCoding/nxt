import "server-only";

import { createServiceClient } from "@/lib/supabase/server";
import {
  PRELAUNCH_INTERESTS,
  PRELAUNCH_PRICES,
  type PrelaunchInterestId,
  type PrelaunchPriceId,
} from "@/lib/prelaunch";

/**
 * Inscriptions de la page de pré-ouverture et réponses au mini-sondage.
 * L'email lui-même est inscrit à la newsletter (cf. modules/newsletter) : il
 * reçoit son code -10 % et sera prévenu de l'ouverture. Ici, on garde en plus
 * d'où vient l'inscrit et ce qu'il a répondu, pour mesurer l'intérêt.
 *
 * Même stockage que la newsletter et le restock (table `settings`, clé/valeur
 * jsonb) faute de pouvoir créer une table via PostgREST — à migrer vers une
 * vraie table si le volume devient important.
 */
const SETTINGS_KEY = "prelaunch_signups";
const MAX_ENTRIES = 50_000;

export type PrelaunchSignup = {
  email: string;
  at: string;
  /** utm_source / ref de l'URL (ex. « instagram »), pour savoir quel post convertit. */
  source: string | null;
  interests: PrelaunchInterestId[];
  price: PrelaunchPriceId | null;
  answeredAt: string | null;
};

async function readAll(): Promise<PrelaunchSignup[]> {
  const db = createServiceClient();
  const { data } = await db.from("settings").select("value").eq("key", SETTINGS_KEY).maybeSingle();
  return (data?.value as { signups?: PrelaunchSignup[] } | null)?.signups ?? [];
}

async function writeAll(signups: PrelaunchSignup[]) {
  const db = createServiceClient();
  const { error } = await db.from("settings").upsert({ key: SETTINGS_KEY, value: { signups } });
  if (error) throw new Error(`[prelaunch] écriture impossible : ${error.message}`);
}

export function normalizeSource(raw: string | null | undefined): string | null {
  const cleaned = (raw ?? "").trim().toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 40);
  return cleaned || null;
}

/** Enregistre l'inscription (idempotent : un email déjà présent n'est pas dupliqué). */
export async function recordPrelaunchSignup(email: string, source: string | null): Promise<void> {
  const signups = await readAll();
  if (signups.some((s) => s.email === email)) return;
  if (signups.length >= MAX_ENTRIES) return;
  signups.push({ email, at: new Date().toISOString(), source, interests: [], price: null, answeredAt: null });
  await writeAll(signups);
}

/**
 * Enregistre les réponses au sondage. Ne s'applique qu'à un email inscrit
 * depuis cette page et qui n'a pas encore répondu : un tiers qui connaîtrait
 * l'email ne peut pas réécrire des réponses existantes.
 */
export async function recordPrelaunchAnswers(
  email: string,
  interests: string[],
  price: string | null
): Promise<{ error?: string }> {
  const validInterests = PRELAUNCH_INTERESTS.map((i) => i.id).filter((id) => interests.includes(id));
  const validPrice = PRELAUNCH_PRICES.find((p) => p.id === price)?.id ?? null;
  if (validInterests.length === 0 && !validPrice) return { error: "Choisis au moins une réponse." };

  const signups = await readAll();
  const entry = signups.find((s) => s.email === email);
  if (!entry) return { error: "Inscription introuvable. Recharge la page et réessaie." };
  if (entry.answeredAt) return {};

  entry.interests = validInterests;
  entry.price = validPrice;
  entry.answeredAt = new Date().toISOString();
  await writeAll(signups);
  return {};
}

export async function countPrelaunchSignups(): Promise<number> {
  return (await readAll()).length;
}

export type PrelaunchStats = {
  total: number;
  last7Days: number;
  answered: number;
  /** Inscriptions par jour sur les 30 derniers jours (du plus ancien au plus récent). */
  perDay: { day: string; count: number }[];
  interests: { id: string; label: string; count: number }[];
  prices: { id: string; label: string; count: number }[];
  sources: { source: string; count: number }[];
  recent: PrelaunchSignup[];
};

export async function getPrelaunchStats(): Promise<PrelaunchStats> {
  const signups = await readAll();
  const now = Date.now();
  const DAY = 24 * 60 * 60 * 1000;

  const perDay: { day: string; count: number }[] = [];
  for (let i = 29; i >= 0; i--) {
    const day = new Date(now - i * DAY).toISOString().slice(0, 10);
    perDay.push({ day, count: 0 });
  }
  const dayIndex = new Map(perDay.map((d, i) => [d.day, i]));

  const sourceCounts = new Map<string, number>();
  let last7Days = 0;
  let answered = 0;
  for (const s of signups) {
    const at = new Date(s.at).getTime();
    if (now - at < 7 * DAY) last7Days++;
    const idx = dayIndex.get(s.at.slice(0, 10));
    if (idx !== undefined) perDay[idx].count++;
    if (s.answeredAt) answered++;
    const src = s.source ?? "direct";
    sourceCounts.set(src, (sourceCounts.get(src) ?? 0) + 1);
  }

  return {
    total: signups.length,
    last7Days,
    answered,
    perDay,
    interests: PRELAUNCH_INTERESTS.map((i) => ({
      id: i.id,
      label: i.label,
      count: signups.filter((s) => s.interests.includes(i.id)).length,
    })).sort((a, b) => b.count - a.count),
    prices: PRELAUNCH_PRICES.map((p) => ({
      id: p.id,
      label: p.label,
      count: signups.filter((s) => s.price === p.id).length,
    })),
    sources: [...sourceCounts.entries()]
      .map(([source, count]) => ({ source, count }))
      .sort((a, b) => b.count - a.count),
    recent: [...signups].reverse().slice(0, 50),
  };
}
