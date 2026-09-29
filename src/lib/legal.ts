/**
 * Source unique des informations légales de NXT : les pages /pages/* (mentions
 * légales, CGV, confidentialité, cookies, livraison, retours, contact) les
 * lisent toutes ici. Une valeur à `null` n'est pas encore connue : la page
 * affiche alors un repère « À compléter » bien visible plutôt qu'une valeur
 * inventée. Pour finaliser le site, il suffit de renseigner ces champs.
 */

export const LEGAL = {
  /** Entrepreneur individuel (micro-entreprise) : la personne et la marque sont distinctes. */
  ownerName: "Joao VIAN--COMTE",
  legalForm: "Entrepreneur individuel (EI)",
  tradeName: "NXT",

  address: {
    line1: "11A rue du Commandant Giradot",
    postalCode: "70000" as string | null,
    city: "Vesoul" as string | null,
  },

  siret: "108 967 597 00015",
  siren: "108 967 597",

  email: "j.viancomte@gmail.com",
  /** Obligatoire pour un éditeur professionnel (LCEN art. 6-III) et pour l'information précontractuelle du consommateur. */
  phone: null as string | null,

  /**
   * Régime de TVA.
   * - "franchise" : franchise en base, « TVA non applicable, art. 293 B du CGI » (aucune TVA facturée)
   * - "assujetti" : prix TTC, TVA collectée
   * - null : pas encore confirmé
   */
  // Régime par défaut d'une micro-entreprise récente : à corriger toi-même dans ce
  // fichier si tu as opté pour l'assujettissement à la TVA (URSSAF/impots.gouv.fr).
  vat: "franchise" as "franchise" | "assujetti" | null,
  vatNumber: null as string | null,

  /** Médiateur de la consommation : obligatoire, à choisir et déclarer avant d'ouvrir la boutique. */
  mediator: {
    name: null as string | null,
    address: null as string | null,
    website: null as string | null,
  },
} as const;

/** Jours accordés au client pour retourner un article (au-delà des 14 jours légaux de rétractation). */
export const RETURN_WINDOW_DAYS = 30;

/** Délai légal de rétractation (art. L221-18 du Code de la consommation). */
export const WITHDRAWAL_DAYS = 14;

/** Durée de conservation d'un compte client inactif, avant suppression. */
export const INACTIVE_ACCOUNT_YEARS = 3;

/** Date de dernière mise à jour des textes — à modifier à chaque changement de fond. */
export const LEGAL_UPDATED = "26 septembre 2026";

export const HOSTS = {
  site: {
    name: "Vercel Inc.",
    address: "440 N Barranca Avenue #4133, Covina, CA 91723, États-Unis",
    website: "https://vercel.com",
  },
  database: {
    name: "Supabase Pte. Ltd.",
    website: "https://supabase.com",
  },
} as const;

/** Adresse postale complète, ou null tant que le code postal ou la ville manquent. */
export function fullAddress(): string | null {
  const { line1, postalCode, city } = LEGAL.address;
  if (!postalCode || !city) return null;
  return `${line1}, ${postalCode} ${city}, France`;
}

/** Liste des informations encore à renseigner (utile pour un contrôle avant mise en ligne). */
export function missingLegalFields(): string[] {
  const missing: string[] = [];
  if (!LEGAL.address.postalCode) missing.push("code postal");
  if (!LEGAL.address.city) missing.push("ville");
  if (!LEGAL.phone) missing.push("téléphone");
  if (!LEGAL.vat) missing.push("régime de TVA");
  if (!LEGAL.mediator.name) missing.push("médiateur de la consommation");
  return missing;
}
