/**
 * Détection d'un format plus grand et plus économique au sein des variantes
 * d'un même produit, à partir du texte de leur titre (ex. "Chocolat / 500g"
 * vs "Chocolat / 1kg"). Partagé entre la fiche produit (AddToCartForm, qui
 * affiche un badge par tuile de format) et le panier (qui propose de passer
 * au format le plus avantageux en un clic).
 */

export type ParsedAmount = { qty: number; unit: "g" | "ml" | "count" };

/** Lit une quantité dans un segment de texte (« 500g », « 1Kg », « 30 gélules »…). */
export function parseAmount(text: string): ParsedAmount | null {
  const match = text.trim().match(/^(\d+(?:[.,]\d+)?)\s*(kg|g|l|ml|cl)?/i);
  if (!match) return null;
  const qty = parseFloat(match[1].replace(",", "."));
  if (!Number.isFinite(qty) || qty <= 0) return null;
  const unit = (match[2] ?? "").toLowerCase();
  if (unit === "kg") return { qty: qty * 1000, unit: "g" };
  if (unit === "g") return { qty, unit: "g" };
  if (unit === "l") return { qty: qty * 1000, unit: "ml" };
  if (unit === "ml") return { qty, unit: "ml" };
  if (unit === "cl") return { qty: qty * 10, unit: "ml" };
  return { qty, unit: "count" };
}

/**
 * Un titre de variante est une liste de segments séparés par "/" (ex.
 * "Chocolat / 500g" -> ["Chocolat", "500g"]). Un seul segment doit porter une
 * quantité ; les autres (parfum, couleur…) doivent rester identiques pour
 * que deux variantes soient comparables (pas de sens à comparer "500g
 * Chocolat" et "1kg Vanille").
 */
function parseVariantTitle(title: string): { identity: string[]; amountIndex: number; amount: ParsedAmount } | null {
  const segments = title.split("/").map((s) => s.trim());
  const amountIndex = segments.findIndex((s) => parseAmount(s) !== null);
  if (amountIndex === -1) return null;
  return {
    identity: segments.filter((_, i) => i !== amountIndex),
    amountIndex,
    amount: parseAmount(segments[amountIndex])!,
  };
}

export type UpsellSibling = {
  variantId: string;
  title: string | null;
  priceCents: number;
  availableStock: number;
  isActive: boolean;
};

export type Upsell = { variantId: string; title: string; savingPct: number };

/**
 * Le meilleur format plus grand et moins cher au gramme/millilitre que la
 * variante actuellement dans le panier, parmi les autres variantes du même
 * produit — ou `null` si aucune ne fait mieux (ou si le produit n'a pas de
 * déclinaison par quantité, ex. un t-shirt).
 */
export function findBestUpsell(
  current: { variantId: string; title: string | null; priceCents: number },
  siblings: UpsellSibling[]
): Upsell | null {
  if (!current.title || current.priceCents <= 0) return null;
  const currentParsed = parseVariantTitle(current.title);
  if (!currentParsed) return null;
  const currentUnitPrice = current.priceCents / currentParsed.amount.qty;

  let best: (Upsell & { unitPrice: number }) | null = null;

  for (const sibling of siblings) {
    if (sibling.variantId === current.variantId) continue;
    if (!sibling.isActive || sibling.availableStock <= 0 || sibling.priceCents <= 0 || !sibling.title) continue;

    const parsed = parseVariantTitle(sibling.title);
    if (!parsed || parsed.amount.unit !== currentParsed.amount.unit) continue;
    if (parsed.amount.qty <= currentParsed.amount.qty) continue;
    if (parsed.identity.join("|") !== currentParsed.identity.join("|")) continue;

    const unitPrice = sibling.priceCents / parsed.amount.qty;
    if (unitPrice >= currentUnitPrice) continue;

    const savingPct = Math.round((1 - unitPrice / currentUnitPrice) * 100);
    if (savingPct <= 0) continue;
    if (best && unitPrice >= best.unitPrice) continue;

    best = { variantId: sibling.variantId, title: sibling.title, savingPct, unitPrice };
  }

  return best ? { variantId: best.variantId, title: best.title, savingPct: best.savingPct } : null;
}
