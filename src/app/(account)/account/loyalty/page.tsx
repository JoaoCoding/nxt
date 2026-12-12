import { createSessionClient } from "@/lib/supabase/server";
import { LOYALTY_TIERS, type LoyaltyTier } from "@/lib/constants";
import { formatMoney } from "@/lib/money";
import { CopyCode } from "@/components/store/copy-code";
import { getShippingSettings } from "@/modules/content/settings";
import { getCustomerRewards, getLoyaltySummary } from "@/modules/loyalty/service";

const TYPE_LABEL = { earn: "Achat", reverse: "Commande remboursée", adjust: "Ajustement" } as const;
const MAX_XP = LOYALTY_TIERS[LOYALTY_TIERS.length - 1].minXp;

function perksFor(tier: LoyaltyTier, shopThresholdCents: number): string[] {
  const perks: string[] = [];
  if (tier.giftCardCents > 0) perks.push(`Carte cadeau de ${formatMoney(tier.giftCardCents)} offerte`);
  if (tier.freeShippingFromCents === 0) perks.push("Livraison toujours offerte");
  else if (tier.freeShippingFromCents !== null) perks.push(`Livraison offerte dès ${formatMoney(tier.freeShippingFromCents)}`);
  else if (tier.minXp === 0) perks.push(`Livraison offerte dès ${formatMoney(shopThresholdCents)}`);
  return perks;
}

function GiftIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <rect x="3" y="8" width="18" height="4" />
      <path d="M12 8v13M5 12v9h14v-9M7.5 8a2.5 2.5 0 0 1 0-5C11 3 12 8 12 8s1-5 4.5-5a2.5 2.5 0 0 1 0 5" />
    </svg>
  );
}

export default async function LoyaltyPage() {
  const session = await createSessionClient();
  const {
    data: { user },
  } = await session.auth.getUser();
  const [{ xp, history, tier, next }, shipping, rewards] = await Promise.all([
    getLoyaltySummary(user!.id),
    getShippingSettings(),
    getCustomerRewards(user!.id),
  ]);

  const fill = Math.min(100, (xp / MAX_XP) * 100);

  return (
    <div className="animate-fade-up">
      {/* Hero : palier, XP et piste de progression jalonnée */}
      <section className="relative overflow-hidden bg-ink p-6 text-paper md:p-10">
        <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-accent/25 blur-3xl" />
        <div className="relative">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">Programme fidélité NXT</p>
          <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-paper/50">Palier actuel</p>
              <p className="nxt-display text-5xl leading-none md:text-6xl">{tier.name}</p>
            </div>
            <p className="text-right">
              <span className="nxt-display text-5xl leading-none md:text-6xl">{xp}</span>
              <span className="ml-2 text-xs font-semibold uppercase tracking-[0.2em] text-paper/50">XP</span>
            </p>
          </div>

          <div className="mx-3 mb-14 mt-10 md:mx-4">
            <div className="relative h-2 rounded-full bg-paper/15">
              <div className="absolute inset-y-0 left-0 rounded-full bg-accent shadow-[0_0_18px_rgba(245,196,24,0.6)]" style={{ width: `${fill}%` }} />
              {LOYALTY_TIERS.map((t, i) => {
                const reached = xp >= t.minXp;
                const left = (t.minXp / MAX_XP) * 100;
                return (
                  <div key={t.id} className="absolute top-1/2" style={{ left: `${left}%` }}>
                    <span
                      className={`absolute left-0 top-0 flex h-6 w-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 text-[10px] font-bold ${
                        reached ? "border-accent bg-accent text-ink" : "border-paper/30 bg-ink text-paper/50"
                      }`}
                    >
                      {reached ? "✓" : i}
                    </span>
                    <span
                      className={`absolute left-0 top-5 -translate-x-1/2 whitespace-nowrap text-center text-[10px] font-semibold uppercase leading-tight tracking-widest ${
                        reached ? "text-paper" : "text-paper/40"
                      }`}
                    >
                      {t.name}
                      <span className="block font-normal normal-case tracking-normal text-paper/50">{t.minXp} XP</span>
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <p className="text-sm text-paper/80">
            {next ? (
              <>
                Encore <strong className="text-accent">{next.minXp - xp} XP</strong> pour passer {next.name}
                {next.giftCardCents > 0 && <> et recevoir {formatMoney(next.giftCardCents)} de carte cadeau</>}.
              </>
            ) : (
              "Palier maximum atteint. Merci d'être des nôtres."
            )}
          </p>
        </div>
      </section>

      <ul className="mt-px grid gap-px bg-line text-sm sm:grid-cols-2">
        {[
          ["Crédité au paiement", "Livraison exclue, après remise"],
          ["Palier à vie", "Il ne redescend jamais"],
        ].map(([title, text]) => (
          <li key={title} className="bg-bone px-5 py-4">
            <p className="font-semibold">{title}</p>
            <p className="text-xs text-muted">{text}</p>
          </li>
        ))}
      </ul>

      {/* Cartes cadeaux, façon vraies cartes */}
      {rewards.length > 0 && (
        <>
          <h2 className="mb-4 mt-12 nxt-display text-xl">Mes cartes cadeaux</h2>
          <ul className="grid gap-4 sm:grid-cols-2">
            {rewards.map((r) => (
              <li
                key={r.code}
                className={`relative overflow-hidden p-5 ${r.used ? "bg-mist text-muted" : "bg-ink text-paper"}`}
              >
                {!r.used && <div aria-hidden className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-accent/20 blur-2xl" />}
                <div className="relative flex items-start justify-between">
                  <div>
                    <p className={`text-[10px] font-semibold uppercase tracking-[0.2em] ${r.used ? "" : "text-accent"}`}>Carte cadeau NXT</p>
                    <p className="nxt-display mt-1 text-4xl leading-none">{formatMoney(r.amountCents)}</p>
                  </div>
                  <GiftIcon className={`h-7 w-7 ${r.used ? "" : "text-accent"}`} />
                </div>
                <div className="relative -mx-5 my-4 border-t border-dashed border-current opacity-30" />
                <div className="relative flex items-center justify-between gap-3">
                  <div>
                    <p className={`font-mono text-sm tracking-[0.2em] ${r.used ? "line-through" : ""}`}>{r.code}</p>
                    <p className="mt-1 text-[11px] opacity-60">{r.used ? "Déjà utilisée" : "À saisir au paiement · usage unique"}</p>
                  </div>
                  {!r.used && <CopyCode code={r.code} variant="inverse" />}
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      {/* Échelle des paliers */}
      <h2 className="mb-5 mt-12 nxt-display text-xl">Les paliers et leurs avantages</h2>
      <ol className="relative flex flex-col gap-4">
        <div aria-hidden className="absolute bottom-6 left-[19px] top-6 w-px bg-line" />
        {LOYALTY_TIERS.map((t, i) => {
          const reached = xp >= t.minXp;
          const current = t.id === tier.id;
          return (
            <li key={t.id} className="relative flex gap-4">
              <span
                className={`z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 text-sm font-bold ${
                  reached ? "border-ink bg-ink text-accent" : "border-line bg-paper text-muted"
                }`}
              >
                {reached ? "✓" : i}
              </span>
              <div
                className={`flex-1 border p-5 transition-colors ${
                  current ? "border-2 border-ink bg-bone" : reached ? "border-ink" : "border-line"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className={`nxt-display text-xl ${reached ? "" : "text-muted"}`}>{t.name}</p>
                  {current ? (
                    <span className="rounded-full bg-accent px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-ink">Vous êtes ici</span>
                  ) : (
                    <span className="text-xs font-semibold uppercase tracking-widest text-muted">{reached ? "Débloqué" : `${t.minXp} XP`}</span>
                  )}
                </div>
                <ul className="mt-3 flex flex-col gap-2 text-sm">
                  {perksFor(t, shipping.freeThresholdCents).map((perk) => (
                    <li key={perk} className={`flex items-center gap-2 ${reached ? "" : "text-muted"}`}>
                      <span aria-hidden className={`flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-bold ${reached ? "bg-accent text-ink" : "bg-mist"}`}>
                        {reached ? "✓" : ""}
                      </span>
                      {perk}
                    </li>
                  ))}
                </ul>
              </div>
            </li>
          );
        })}
      </ol>

      <h2 className="mb-4 mt-12 nxt-display text-xl">Historique</h2>
      {history.length === 0 ? (
        <div className="border border-dashed border-line p-8 text-center text-sm text-muted">
          Aucun mouvement pour le moment.
          <br />
          Votre première XP arrive dès votre prochaine commande.
        </div>
      ) : (
        <ul className="divide-y divide-line border border-line">
          {history.map((t) => (
            <li key={t.id} className="flex items-center gap-4 px-4 py-3 text-sm">
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-base font-bold ${
                  t.points > 0 ? "bg-accent text-ink" : "bg-bone text-muted"
                }`}
                aria-hidden
              >
                {t.points > 0 ? "+" : "−"}
              </span>
              <span className="flex-1">
                <span className="block font-semibold">{TYPE_LABEL[t.type]}</span>
                <span className="text-xs text-muted">
                  {new Date(t.created_at).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}
                </span>
              </span>
              <span className={`font-semibold tabular-nums ${t.points > 0 ? "" : "text-muted"}`}>
                {t.points > 0 ? `+${t.points}` : t.points} XP
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
