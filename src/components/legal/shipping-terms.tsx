import { formatMoney } from "@/lib/money";
import { getShippingSettings } from "@/modules/content/settings";

/**
 * Conditions de livraison lues en direct dans Admin → Livraison : modifier un
 * tarif ou un délai met à jour la page Livraison et les CGV sans toucher au code.
 * Le site ne livre qu'en France (métropolitaine).
 */
export async function ShippingTerms() {
  const shipping = await getShippingSettings();
  const carriers = shipping.carriers.join(", ");

  return (
    <>
      <p>
        NXT livre uniquement en <strong>France</strong>{carriers && <>, via {carriers}</>}.
      </p>
      <ul>
        <li>
          <strong>Livraison standard</strong> : {formatMoney(shipping.standardCents)}, délai indicatif de {shipping.standardDelay}.
        </li>
        {shipping.expressEnabled && (
          <li>
            <strong>Livraison express</strong> : {formatMoney(shipping.expressCents)}, délai indicatif de {shipping.expressDelay}.
          </li>
        )}
        {shipping.freeThresholdCents > 0 && (
          <li>
            <strong>Livraison offerte</strong> dès {formatMoney(shipping.freeThresholdCents)} d&apos;achat, ou avec un code promotionnel qui
            l&apos;indique.
          </li>
        )}
      </ul>
      <p>
        Les frais de livraison sont affichés avant le paiement, dans le récapitulatif de commande. Les délais sont donnés à titre
        indicatif.
      </p>
    </>
  );
}
