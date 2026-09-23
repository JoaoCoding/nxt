"use client";

import { RotateCcw, ShieldCheck, Truck } from "lucide-react";
import { DeliveryEstimate } from "./delivery-estimate";
import { RestockNotifyForm } from "./restock-notify-form";
import { useVariantSelection } from "./variant-selection";

/**
 * Bloc de réassurance sous le bouton d'achat. Si la variante choisie ne peut
 * pas être achetée (rupture sans précommande, ou prix manquant), on ne
 * promet ni livraison ni retours pour rien : le bloc devient « Indisponible »
 * + une inscription pour être prévenu par email au retour en stock.
 */
export function AvailabilityBox({
  standardDelay,
  freeShipping,
  returnsDays,
}: {
  standardDelay: string;
  freeShipping: string | null;
  returnsDays: string | undefined;
}) {
  const { selectedVariant } = useVariantSelection();
  const buyable =
    !!selectedVariant &&
    selectedVariant.priceCents > 0 &&
    (selectedVariant.availableStock > 0 || selectedVariant.allowPreorder);

  if (!buyable) {
    return (
      <div className="rounded-2xl bg-bone p-5 text-sm">
        <p className="font-semibold text-ink">Indisponible</p>
        <p className="mt-1 text-ink/70">Laissez votre email, on vous préviendra dès le retour en stock.</p>
        {selectedVariant && <RestockNotifyForm variantId={selectedVariant.id} />}
      </div>
    );
  }

  return (
    <div className="rounded-2xl bg-bone p-5 text-sm">
      <div className="grid grid-cols-2 gap-4">
        <div className="flex items-start gap-2.5">
          <Truck size={18} className="mt-0.5 shrink-0" />
          <span className="font-semibold">
            {selectedVariant.availableStock > 0 ? "Disponible immédiatement" : "Sur précommande"}
          </span>
        </div>
        <div className="flex items-start gap-2.5">
          <ShieldCheck size={18} className="mt-0.5 shrink-0" />
          <span className="font-semibold">Paiement sécurisé</span>
        </div>
      </div>
      <div className="mt-4 flex flex-col gap-1.5 border-t border-line pt-4 text-ink/80">
        <p>
          <DeliveryEstimate delay={standardDelay} />
          {freeShipping && <span className="block text-xs text-muted">{freeShipping}</span>}
        </p>
        <p className="flex items-center gap-2">
          <RotateCcw size={14} className="shrink-0" />
          {returnsDays ? `Retours acceptés sous ${returnsDays} jours` : "Retours acceptés"}
        </p>
      </div>
    </div>
  );
}
