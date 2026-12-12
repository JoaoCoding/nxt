/**
 * Pré-ouverture : quand elle est activée depuis Admin → Pré-ouverture, le
 * site affiche la page /bientot (inscription + 2 questions pour sonder
 * l'intérêt) au lieu de la boutique. Le réglage lui-même est dans
 * modules/prelaunch/settings.ts.
 *
 * Module pur : constantes partagées entre le proxy, la page et l'admin.
 */
export const PRELAUNCH_PATH = "/bientot";
export const PRELAUNCH_PREVIEW_COOKIE = "nxt_preview";

/**
 * En dessous de ce nombre d'inscrits, on n'affiche pas de compteur public :
 * « 12 personnes inscrites » dessert plus qu'il ne rassure.
 */
export const PRELAUNCH_PUBLIC_COUNT_MIN = 100;

/** Question 1 — ce qui les intéresse (plusieurs choix possibles). */
export const PRELAUNCH_INTERESTS = [
  { id: "tees", label: "T-shirts" },
  { id: "hoodies", label: "Sweats & hoodies" },
  { id: "training", label: "Shorts & training" },
  { id: "outerwear", label: "Vestes" },
  { id: "accessories", label: "Accessoires" },
] as const;

/** Question 2 — prix jugé juste pour un t-shirt (un seul choix). */
export const PRELAUNCH_PRICES = [
  { id: "lt30", label: "Moins de 30 €" },
  { id: "30-40", label: "30 – 40 €" },
  { id: "40-50", label: "40 – 50 €" },
  { id: "50plus", label: "50 € et +" },
] as const;

export type PrelaunchInterestId = (typeof PRELAUNCH_INTERESTS)[number]["id"];
export type PrelaunchPriceId = (typeof PRELAUNCH_PRICES)[number]["id"];

/** Heure de Paris saisie dans un <input type="datetime-local"> → ISO (UTC). */
export function parisLocalToIso(local: string): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(local);
  if (!m) return null;
  const asUtc = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
  // Décalage de Paris à cet instant (+1 h l'hiver, +2 h l'été).
  const offset = parisOffsetMs(asUtc);
  return new Date(asUtc - offset).toISOString();
}

/** ISO → valeur d'un <input type="datetime-local"> en heure de Paris. */
export function isoToParisLocal(iso: string | null): string {
  if (!iso) return "";
  const time = new Date(iso).getTime();
  if (Number.isNaN(time)) return "";
  return new Date(time + parisOffsetMs(time)).toISOString().slice(0, 16);
}

function parisOffsetMs(time: number): number {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Paris",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(time));
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  const paris = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"));
  return paris - Math.floor(time / 60_000) * 60_000;
}
