import "server-only";
import Stripe from "stripe";

/**
 * Instanciation paresseuse, comme pour Resend (cf. lib/email/resend.ts) :
 * le SDK Stripe lève une exception dans son constructeur si la clé API est
 * absente/vide. Ce module est importé par des Server Actions et Route
 * Handlers qui sont eux-mêmes parcourus par `next build` (collecte des
 * métadonnées de page) — sans clé configurée, ça faisait échouer le build
 * entier même sur des routes qui n'appellent jamais Stripe pendant le build.
 *
 * On expose `stripe` comme un Proxy : la vraie instance n'est créée qu'au
 * premier accès réel (ex. `stripe.checkout.sessions.create(...)`), jamais au
 * chargement du module. Si la clé manque toujours à ce moment-là, Stripe
 * renverra une erreur d'authentification normale au premier appel API —
 * ce qui est le comportement attendu tant que STRIPE_SECRET_KEY n'est pas
 * renseignée.
 */
let instance: Stripe | null = null;

function getInstance(): Stripe {
  if (!instance) {
    instance = new Stripe(process.env.STRIPE_SECRET_KEY || "sk_test_not_configured", {
      apiVersion: "2026-08-26.dahlia",
      typescript: true,
    });
  }
  return instance;
}

export const stripe: Stripe = new Proxy({} as Stripe, {
  get(_target, prop, receiver) {
    return Reflect.get(getInstance(), prop, receiver);
  },
});
