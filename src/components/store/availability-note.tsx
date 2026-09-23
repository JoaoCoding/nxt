"use client";

import { Truck } from "lucide-react";
import { useVariantSelection } from "./variant-selection";

/**
 * « Disponible immédiatement » / « Sur précommande » selon la variante
 * réellement choisie — masqué dès que cette variante ne peut pas être
 * achetée (rupture sans précommande, ou prix manquant), pour ne jamais
 * promettre une disponibilité qui n'existe pas.
 */
export function AvailabilityNote() {
  const { selectedVariant } = useVariantSelection();
  const buyable =
    !!selectedVariant &&
    selectedVariant.priceCents > 0 &&
    (selectedVariant.availableStock > 0 || selectedVariant.allowPreorder);

  if (!buyable) return null;

  return (
    <div className="flex items-start gap-2.5">
      <Truck size={18} className="mt-0.5 shrink-0" />
      <span className="font-semibold">
        {selectedVariant!.availableStock > 0 ? "Disponible immédiatement" : "Sur précommande"}
      </span>
    </div>
  );
}
