/**
 * Toutes les valeurs monétaires sont stockées et calculées en centimes (integer)
 * pour éviter les erreurs d'arrondi flottant. Ce module centralise la conversion
 * vers l'affichage — c'est la seule couche qui doit connaître le formatage devise.
 */

export function formatMoney(cents: number, currency = "EUR", locale = "fr-FR") {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
  }).format(cents / 100);
}

export function centsToUnits(cents: number) {
  return cents / 100;
}

export function unitsToCents(units: number) {
  return Math.round(units * 100);
}
