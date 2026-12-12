import { LOYALTY_TIERS, LOYALTY_XP_PER_EURO, type LoyaltyTier } from "@/lib/constants";

/** XP rapportée par un montant : arrondie à l'euro supérieur (6,99 € = 7 XP). */
export function xpForCents(cents: number): number {
  return Math.max(0, Math.ceil(cents / 100)) * LOYALTY_XP_PER_EURO;
}

export function tierForXp(xp: number): { tier: LoyaltyTier; next: LoyaltyTier | null } {
  const index = LOYALTY_TIERS.reduce((best, t, i) => (xp >= t.minXp ? i : best), 0);
  return { tier: LOYALTY_TIERS[index], next: LOYALTY_TIERS[index + 1] ?? null };
}
