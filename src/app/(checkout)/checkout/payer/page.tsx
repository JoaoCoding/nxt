import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Image from "next/image";
import { StripePaymentSection } from "@/components/store/stripe-payment";
import { CheckoutSecurityNote } from "@/components/store/checkout-chrome";
import { buildMetadata } from "@/lib/seo/metadata";
import { formatMoney } from "@/lib/money";
import { SITE_URL } from "@/lib/constants";
import { getOrderForConfirmation } from "@/modules/orders/queries";

export const metadata: Metadata = buildMetadata({
  title: "Paiement",
  description: "Réglez votre commande NXT.",
  path: "/checkout/payer",
  seo: { noIndex: true },
});

export default async function CheckoutPayPage({
  searchParams,
}: {
  searchParams: Promise<{ order?: string; client_secret?: string }>;
}) {
  const { order: orderNumber, client_secret: clientSecret } = await searchParams;
  if (!orderNumber || !clientSecret) notFound();

  // Le PaymentIntent id (avant `_secret_`) sert de jeton de vérification, comme
  // pour la page de confirmation : seul le détenteur du client secret peut
  // consulter le récapitulatif de cette commande précise.
  const paymentIntentId = clientSecret.split("_secret_")[0];
  const result = await getOrderForConfirmation(orderNumber, paymentIntentId);
  if (!result) notFound();
  const { order, items } = result;

  return (
    <div className="nxt-container py-10 md:py-14">
      <div className="grid gap-8 lg:grid-cols-[1fr_320px] lg:items-start lg:gap-12">
        <div className="rounded-2xl border border-line bg-paper p-6 shadow-sm md:p-8">
          <p className="mb-1 text-xs font-semibold uppercase tracking-[0.2em] text-muted">Commande {orderNumber}</p>
          <h1 className="mb-6 nxt-display text-2xl md:text-3xl">Paiement</h1>

          <StripePaymentSection clientSecret={clientSecret} returnUrl={`${SITE_URL}/checkout/success?order=${orderNumber}`} />

          <div className="mt-4">
            <CheckoutSecurityNote />
          </div>
        </div>

        <div className="flex flex-col gap-4 rounded-2xl border border-line bg-paper p-5 text-sm shadow-sm lg:sticky lg:top-8">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-muted">Récapitulatif</h2>
          <div className="flex flex-col gap-4">
            {items.map((item) => (
              <div key={item.id} className="flex items-center gap-3">
                <div className="relative h-14 w-14 shrink-0">
                  <div className="h-full w-full overflow-hidden rounded-xl bg-bone">
                    {item.image_url && <Image src={item.image_url} alt={item.product_name} fill sizes="56px" className="object-cover" />}
                  </div>
                  <span className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-ink text-xs font-bold text-paper ring-2 ring-paper">
                    {item.quantity}
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    {item.product_name}
                    {item.quantity > 1 && <span className="text-muted"> × {item.quantity}</span>}
                  </p>
                  {item.variant_title && <p className="truncate text-xs text-muted">{item.variant_title}</p>}
                </div>
                <span className="shrink-0 text-sm font-semibold">{formatMoney(item.total_cents)}</span>
              </div>
            ))}
          </div>

          <dl className="flex flex-col gap-2 border-t border-line pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted">Sous-total</dt>
              <dd>{formatMoney(order.subtotal_cents)}</dd>
            </div>
            {order.discount_cents > 0 && (
              <div className="flex justify-between text-success">
                <dt>Réduction</dt>
                <dd>-{formatMoney(order.discount_cents)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-muted">Livraison</dt>
              <dd>{order.shipping_cents === 0 ? "Gratuite" : formatMoney(order.shipping_cents)}</dd>
            </div>
            <div className="mt-1 flex justify-between border-t border-line pt-3 text-base font-bold">
              <dt>Total</dt>
              <dd>{formatMoney(order.total_cents)}</dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  );
}
