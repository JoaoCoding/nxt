"use client";

import { useState } from "react";
import { loadStripe } from "@stripe/stripe-js";
import { Elements, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";
import { Button } from "@/components/ui/button";

const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? "");

/**
 * Paiement embarqué : la carte est saisie directement sur la page (Stripe
 * Elements), pas de redirection vers une page Stripe hébergée. `clientSecret`
 * vient du PaymentIntent créé par `createCheckoutSessionAction` une fois la
 * commande enregistrée.
 */
export function StripePaymentSection({ clientSecret, returnUrl }: { clientSecret: string; returnUrl: string }) {
  return (
    <Elements
      stripe={stripePromise}
      options={{ clientSecret, appearance: { theme: "flat", variables: { colorPrimary: "#000000", borderRadius: "10px" } } }}
    >
      <PaymentForm returnUrl={returnUrl} />
    </Elements>
  );
}

function PaymentForm({ returnUrl }: { returnUrl: string }) {
  const stripe = useStripe();
  const elements = useElements();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!stripe || !elements) return;
    setSubmitting(true);
    setError(null);

    // En cas de succès, Stripe redirige lui-même vers `returnUrl` : le code
    // qui suit ne s'exécute que si la confirmation échoue immédiatement
    // (carte refusée, champ invalide…).
    const { error: confirmError } = await stripe.confirmPayment({
      elements,
      confirmParams: { return_url: returnUrl },
    });

    setError(confirmError?.message ?? "Le paiement a échoué. Merci de vérifier vos informations et réessayer.");
    setSubmitting(false);
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <PaymentElement />
      {error && <p className="text-sm text-danger">{error}</p>}
      {/* Formule imposée par l'art. L221-14 du Code de la consommation : le bouton qui déclenche
          effectivement le paiement doit énoncer sans ambiguïté l'obligation de payer. */}
      <Button type="submit" variant="primary" size="lg" disabled={!stripe || submitting} className="w-full">
        {submitting ? "Paiement en cours…" : "Commande avec obligation de paiement"}
      </Button>
    </form>
  );
}
