"use client";

import { useSyncExternalStore } from "react";

function addBusinessDays(from: Date, days: number) {
  const date = new Date(from);
  let added = 0;
  while (added < days) {
    date.setDate(date.getDate() + 1);
    if (date.getDay() !== 0 && date.getDay() !== 6) added++;
  }
  return date;
}

const fmt = new Intl.DateTimeFormat("fr-FR", { weekday: "short", day: "numeric", month: "short" });
const noopSubscribe = () => () => {};

/**
 * « Livré entre le mar. 24 et le ven. 27 sept. », calculé à partir du délai
 * saisi dans Admin → Livraison (« 2 à 5 jours ouvrés »). Calculé dans le
 * navigateur pour rester juste même si la page est servie depuis le cache ;
 * si le délai ne contient pas de chiffres, on affiche le texte tel quel.
 */
export function DeliveryEstimate({ delay }: { delay: string }) {
  const onClient = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const numbers = delay.match(/\d+/g)?.map(Number) ?? [];

  if (!onClient || numbers.length === 0) return <>Livré en {delay}</>;

  const today = new Date();
  const min = addBusinessDays(today, numbers[0]);
  const max = addBusinessDays(today, numbers[numbers.length - 1]);
  return numbers.length > 1 && numbers[0] !== numbers[numbers.length - 1] ? (
    <>
      Livré entre le <strong className="font-semibold">{fmt.format(min)}</strong> et le{" "}
      <strong className="font-semibold">{fmt.format(max)}</strong>
    </>
  ) : (
    <>
      Livré le <strong className="font-semibold">{fmt.format(max)}</strong>
    </>
  );
}
