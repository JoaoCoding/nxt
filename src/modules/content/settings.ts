import "server-only";

import { createServiceClient } from "@/lib/supabase/server";

/**
 * Interrupteurs d'univers (Admin → Paramètres). Absent = activé : le site reste
 * identique tant que l'interrupteur n'a pas été utilisé.
 */
export async function getNutritionEnabled(): Promise<boolean> {
  if (process.env.NUTRITION_ENABLED === "false") return false;
  const db = createServiceClient();
  const { data } = await db.from("settings").select("value").eq("key", "features").maybeSingle();
  return (data?.value as { nutrition_enabled?: boolean } | null)?.nutrition_enabled !== false;
}

/**
 * Contenus éditables de la vitrine, stockés dans la table `settings`
 * (clé/valeur jsonb) — pas de nouvelle table : ces contenus sont peu nombreux,
 * lus à chaque page et modifiés depuis l'admin.
 */

export type AnnouncementMessage = {
  id: string;
  text: string;
  href: string;
  /** Code promo affiché en pastille cliquable-à-copier à la fin du message ; vide = aucun. */
  code: string;
};

export type Announcement = {
  enabled: boolean;
  rotateSeconds: number;
  messages: AnnouncementMessage[];
};

/**
 * Compte à rebours personnalisable (soldes, drop, fin de précommande…).
 * `placement` décide où il s'affiche ; un slide du hero peut aussi pointer
 * vers un événement précis via `countdownId`.
 */
export type CountdownEvent = {
  id: string;
  name: string;
  label: string;
  target: string;
  href: string;
  expiredText: string;
  placement: "none" | "banner";
  enabled: boolean;
};

/** Les neuf points d'ancrage possibles pour recadrer une image (cf. object-position). */
export type ImageFocalPoint =
  | "center"
  | "top"
  | "bottom"
  | "left"
  | "right"
  | "top-left"
  | "top-right"
  | "bottom-left"
  | "bottom-right";

/**
 * Classes Tailwind correspondantes, écrites en toutes lettres pour que le JIT les génère :
 * une valeur construite dynamiquement (ex. `object-${point}`) ne serait pas détectée au build.
 * Partagé entre la vitrine et l'admin (aperçu) pour que le rendu soit identique aux deux endroits.
 */
export const FOCAL_POINT_CLASSES: Record<ImageFocalPoint, string> = {
  center: "object-center",
  top: "object-top",
  bottom: "object-bottom",
  left: "object-left",
  right: "object-right",
  "top-left": "object-left-top",
  "top-right": "object-right-top",
  "bottom-left": "object-left-bottom",
  "bottom-right": "object-right-bottom",
};

/** Les deux cartes d'univers de l'accueil (Clothing / Nutrition). */
export type UniverseTile = {
  id: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  href: string;
  imageUrl: string;
  /** Quelle partie de l'image rester visible une fois recadrée (object-cover). */
  focalPoint: ImageFocalPoint;
  enabled: boolean;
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
  /** "" = aucun, "preorder" = précommande en cours, sinon l'id d'un CountdownEvent. */
  countdownId: string;
  /** false = on n'affiche que l'image (utile quand le visuel porte déjà son texte). */
  showText: boolean;
  /** Intensité du voile sombre posé sur l'image, de 0 (aucun) à 90. */
  overlay: number;
};

export const DEFAULT_ANNOUNCEMENT: Announcement = {
  enabled: true,
  rotateSeconds: 5,
  messages: [
    { id: "default-1", text: "Livraison offerte dès 70 € — retours sous 30 jours", href: "", code: "" },
  ],
};

export const DEFAULT_HERO_SLIDES: HeroSlide[] = [
  {
    id: "default",
    eyebrow: "Nouveau drop — Archive 001",
    title: "More than sport.",
    subtitle: "Vêtements techniques et nutrition de performance, pensés pour ceux qui progressent.",
    ctaLabel: "Acheter",
    ctaHref: "/shop/clothing",
    secondaryLabel: "Nutrition",
    secondaryHref: "/performance",
    imageUrl: "/placeholders/hero.svg",
    countdownId: "preorder",
    showText: true,
    overlay: 70,
  },
];

export const DEFAULT_UNIVERSE_TILES: UniverseTile[] = [
  {
    id: "clothing",
    title: "NXT Vêtements",
    subtitle: "Oversized, activewear, seamless.",
    ctaLabel: "Découvrir",
    href: "/shop/clothing",
    imageUrl: "/placeholders/tile-clothing.svg",
    focalPoint: "center",
    enabled: true,
  },
  {
    id: "nutrition",
    title: "NXT Nutrition",
    subtitle: "Whey, créatine, pre-workout.",
    ctaLabel: "Découvrir",
    href: "/performance",
    imageUrl: "/placeholders/tile-nutrition.svg",
    focalPoint: "center",
    enabled: true,
  },
];

/** Vrai si un lien mène à l'univers Nutrition (catégorie, page Performance ou fiche nutrition). */
export function isNutritionHref(href: string): boolean {
  return /^\/(performance|shop\/nutrition)(\/|\?|$)/.test(href.trim());
}

export async function getUniverseTiles(): Promise<UniverseTile[]> {
  const db = createServiceClient();
  const { data } = await db.from("settings").select("value").eq("key", "universe_tiles").maybeSingle();
  const tiles = (data?.value as { tiles?: (Partial<UniverseTile> & Omit<UniverseTile, "focalPoint">)[] } | null)?.tiles;
  if (!tiles || tiles.length === 0) return DEFAULT_UNIVERSE_TILES;
  // Cartes enregistrées avant l'ajout du point d'ancrage : recadrage centré par défaut.
  return tiles.map((tile) => ({ ...tile, focalPoint: tile.focalPoint ?? "center" }));
}

/**
 * Mise en forme des cartes d'univers sur l'accueil :
 * - "diagonal" : une bannière pleine largeur, les cartes se rejoignent en biais.
 * - "grid" : la grille classique d'avant, cartes contenues côte à côte.
 * `height` ne s'applique qu'au style "diagonal" (la grille garde un ratio 16/9 par carte).
 */
export type UniverseBannerSettings = {
  style: "diagonal" | "grid";
  height: "compact" | "normal" | "large";
};

export const DEFAULT_UNIVERSE_BANNER: UniverseBannerSettings = { style: "diagonal", height: "normal" };

export async function getUniverseBannerSettings(): Promise<UniverseBannerSettings> {
  const db = createServiceClient();
  const { data } = await db.from("settings").select("value").eq("key", "universe_banner").maybeSingle();
  const value = data?.value as Partial<UniverseBannerSettings> | null;
  return { ...DEFAULT_UNIVERSE_BANNER, ...value };
}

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
    (value.text ? [{ id: "legacy", text: value.text, href: value.href ?? "", code: "" }] : DEFAULT_ANNOUNCEMENT.messages);

  return {
    enabled: value.enabled ?? true,
    rotateSeconds: value.rotateSeconds ?? DEFAULT_ANNOUNCEMENT.rotateSeconds,
    messages: messages.filter((m) => m.text.trim().length > 0).map((m) => ({ ...m, code: m.code ?? "" })),
  };
}

export async function getHeroSlides(): Promise<HeroSlide[]> {
  const db = createServiceClient();
  const { data } = await db.from("settings").select("value").eq("key", "hero_slides").maybeSingle();
  const slides = (data?.value as { slides?: (HeroSlide & { showCountdown?: boolean })[] } | null)?.slides;
  if (!slides || slides.length === 0) return DEFAULT_HERO_SLIDES;

  // Ancien format : un booléen qui pointait toujours vers la précommande,
  // et pas de réglage de texte ni de voile.
  return slides.map(({ showCountdown, ...slide }) => ({
    ...slide,
    countdownId: slide.countdownId ?? (showCountdown ? "preorder" : ""),
    showText: slide.showText ?? true,
    overlay: typeof slide.overlay === "number" ? slide.overlay : 70,
  }));
}

export async function getCountdowns(): Promise<CountdownEvent[]> {
  const db = createServiceClient();
  const { data } = await db.from("settings").select("value").eq("key", "countdowns").maybeSingle();
  return (data?.value as { events?: CountdownEvent[] } | null)?.events ?? [];
}

/** Le compte à rebours à afficher en bandeau, s'il y en a un d'actif. */
export async function getBannerCountdown(): Promise<CountdownEvent | null> {
  const events = await getCountdowns();
  const candidates = events.filter((e) => e.enabled && e.placement === "banner");
  if (candidates.length === 0) return null;

  // Un événement terminé sans message de fin n'a plus rien à dire.
  const live = candidates.filter((e) => new Date(e.target).getTime() > Date.now() || e.expiredText.trim());
  if (live.length === 0) return null;

  // Le plus proche de sa fin d'abord.
  return live.sort((a, b) => new Date(a.target).getTime() - new Date(b.target).getTime())[0];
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

/**
 * Textes de la page d'accueil : la liste des sections de produits (ajoutables,
 * supprimables, réordonnables), le message affiché quand le catalogue est
 * encore vide, et le bloc « Rejoins le mouvement ». Les cartes d'univers, le
 * hero et le bandeau ont chacun leur propre clé ci-dessus.
 */
export type HomepageSectionSource = "all" | "clothing" | "nutrition" | "category" | "collection";

/** Une grille de produits sur l'accueil (« Le premier drop », « Clothing »…). */
export type HomepageProductSection = {
  id: string;
  enabled: boolean;
  title: string;
  description: string;
  /** Nombre de produits affichés dans la grille. */
  limit: number;
  /** D'où viennent les produits de cette section. */
  source: HomepageSectionSource;
  /** Slug de la catégorie ou de la collection, utilisé seulement si `source` vaut "category" ou "collection". */
  sourceSlug: string;
  /** Lien et texte du « voir tout » de la section (libres, ex. /shop/clothing). */
  href: string;
  hrefLabel: string;
};

export type HomepageEmptyState = {
  title: string;
  description: string;
  primaryLabel: string;
  primaryHref: string;
  secondaryLabel: string;
  secondaryHref: string;
};

export type HomepageMembersCta = {
  enabled: boolean;
  title: string;
  description: string;
  buttonLabel: string;
  buttonHref: string;
};

export type HomepageSettings = {
  sections: HomepageProductSection[];
  emptyState: HomepageEmptyState;
  membersCta: HomepageMembersCta;
};

export const DEFAULT_HOMEPAGE_SECTIONS: HomepageProductSection[] = [
  {
    id: "drop",
    enabled: true,
    title: "Le premier drop",
    description: "Vêtements et Nutrition, lancés ensemble",
    limit: 8,
    source: "all",
    sourceSlug: "",
    href: "/shop",
    hrefLabel: "Tout voir",
  },
  {
    id: "clothing",
    enabled: true,
    title: "Vêtements",
    description: "Les pièces du drop",
    limit: 4,
    source: "clothing",
    sourceSlug: "",
    href: "/shop/clothing",
    hrefLabel: "Voir tout",
  },
  {
    id: "nutrition",
    enabled: true,
    title: "Nutrition",
    description: "La gamme de lancement",
    limit: 4,
    source: "nutrition",
    sourceSlug: "",
    href: "/performance",
    hrefLabel: "Voir tout",
  },
];

export const DEFAULT_HOMEPAGE_SETTINGS: HomepageSettings = {
  sections: DEFAULT_HOMEPAGE_SECTIONS,
  emptyState: {
    title: "Le premier drop arrive",
    description:
      "Vêtements et Nutrition sortent ensemble. Créez un compte pour être prévenu en premier et accéder à la précommande.",
    primaryLabel: "Être prévenu",
    primaryHref: "/register",
    secondaryLabel: "Découvrir NXT",
    secondaryHref: "/about",
  },
  membersCta: {
    enabled: true,
    title: "Rejoins le mouvement NXT",
    description: "Accès prioritaire aux drops, offres membres et contenu performance.",
    buttonLabel: "Créer un compte",
    buttonHref: "/register",
  },
};

const SECTION_SOURCES = new Set<HomepageSectionSource>(["all", "clothing", "nutrition", "category", "collection"]);

export async function getHomepageSettings(): Promise<HomepageSettings> {
  const db = createServiceClient();
  const { data } = await db.from("settings").select("value").eq("key", "homepage_sections").maybeSingle();
  const value = data?.value as (Partial<HomepageSettings> & { sections?: Partial<HomepageProductSection>[] }) | null;
  if (!value) return DEFAULT_HOMEPAGE_SETTINGS;

  // Absence de liste (ancien format à sections fixes, ou rien du tout) :
  // on repart de la liste par défaut plutôt que de deviner une migration.
  const sections =
    Array.isArray(value.sections) && value.sections.length > 0
      ? value.sections.map((s, i) => ({
          id: s.id || `section-${i}`,
          enabled: s.enabled ?? true,
          title: s.title ?? "",
          description: s.description ?? "",
          limit: s.limit && s.limit > 0 ? s.limit : 8,
          source: s.source && SECTION_SOURCES.has(s.source) ? s.source : "all",
          sourceSlug: s.sourceSlug ?? "",
          href: s.href ?? "",
          hrefLabel: s.hrefLabel ?? "Voir tout",
        }))
      : DEFAULT_HOMEPAGE_SECTIONS;

  return {
    sections,
    emptyState: { ...DEFAULT_HOMEPAGE_SETTINGS.emptyState, ...value.emptyState },
    membersCta: { ...DEFAULT_HOMEPAGE_SETTINGS.membersCta, ...value.membersCta },
  };
}

/**
 * Guide des tailles (Clothing) ou des portions/dosage (Nutrition), affiché en
 * accordéon sur la fiche produit. `rows` est un texte brut, une ligne par
 * ligne du tableau, colonnes séparées par « | » ; la première ligne sert
 * d'en-tête. Vide tant que l'admin ne l'a pas rempli — on n'invente aucune
 * mesure.
 */
export type SizeGuide = {
  title: string;
  intro: string;
  rows: string;
};

export type SizeGuides = {
  clothing: SizeGuide;
  nutrition: SizeGuide;
};

export const DEFAULT_SIZE_GUIDES: SizeGuides = {
  clothing: { title: "Guide des tailles", intro: "", rows: "" },
  nutrition: { title: "Guide des portions", intro: "", rows: "" },
};

export async function getSizeGuides(): Promise<SizeGuides> {
  const db = createServiceClient();
  const { data } = await db.from("settings").select("value").eq("key", "size_guides").maybeSingle();
  const value = data?.value as Partial<SizeGuides> | null;
  if (!value) return DEFAULT_SIZE_GUIDES;

  return {
    clothing: { ...DEFAULT_SIZE_GUIDES.clothing, ...value.clothing },
    nutrition: { ...DEFAULT_SIZE_GUIDES.nutrition, ...value.nutrition },
  };
}

/** Parse « rows » en tableau de cellules ; la première ligne est l'en-tête. */
export function parseGuideTable(rows: string): string[][] {
  return rows
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => line.split("|").map((cell) => cell.trim()));
}

/**
 * Image de remplacement pour la vignette d'un produit dans les grilles
 * (boutique, accueil, « tu aimeras aussi »…) — jamais utilisée sur la fiche
 * produit elle-même. Stockée à part plutôt que dans `product_images` pour
 * qu'aucun filtre de galerie n'ait jamais à l'exclure explicitement.
 */
export type ProductCardImages = Record<string, string>;

export async function getProductCardImages(): Promise<ProductCardImages> {
  const db = createServiceClient();
  const { data } = await db.from("settings").select("value").eq("key", "product_card_images").maybeSingle();
  return (data?.value as ProductCardImages | null) ?? {};
}
