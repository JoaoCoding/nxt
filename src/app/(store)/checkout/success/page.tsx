import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ButtonLink } from "@/components/ui/button";
import { formatMoney } from "@/lib/money";
import { buildMetadata } from "@/lib/seo/metadata";
import { getOrderForConfirmation } from "@/modules/orders/queries";

export const metadata: Metadata = buildMetadata({
  title: "Commande confirmée",
  description: "Merci pour votre commande NXT.",
  path: "/checkout/success",
  seo: { noIndex: true },
});

export default async function CheckoutSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ order?: string; session_id?: string }>;
}) {
  const { order: orderNumber, session_id: sessionId } = await searchParams;
  if (!orderNumber || !sessionId) notFound();

  const result = await getOrderForConfirmation(orderNumber, sessionId);
  if (!result) notFound();

  const { order, items } = result;
  const isConfirmed = order.status === "paid" || order.payment_status === "paid";

  return (
    <div className="nxt-container flex flex-col items-center py-16 md:py-24">
      <div className="w-full max-w-xl text-center">
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-volt-ink">
          {isConfirmed ? "Commande confirmée" : "Paiement en cours de confirmation"}
        </p>
        <h1 className="font-display text-3xl font-black md:text-4xl">Merci pour votre commande !</h1>
        <p className="mt-2 text-muted">
          Commande <strong>{order.order_number}</strong> — un email de confirmation a été envoyé à {order.email}.
        </p>

        <div className="mt-10 rounded-2xl border border-line p-6 text-left">
          {items.map((item) => (
            <div key={item.id} className="flex justify-between border-b border-line py-3 text-sm last:border-0">
              <span>
                {item.product_name} {item.variant_title ? `— ${item.variant_title}` : ""} × {item.quantity}
              </span>
              <span className="font-semibold">{formatMoney(item.total_cents)}</span>
            </div>
          ))}
          <div className="mt-4 flex justify-between text-base font-semibold">
            <span>Total</span>
            <span>{formatMoney(order.total_cents)}</span>
          </div>
        </div>

        <div className="mt-8 flex justify-center gap-4">
          <ButtonLink href="/account/orders" variant="outline">
            Voir mes commandes
          </ButtonLink>
          <ButtonLink href="/shop">Continuer mes achats</ButtonLink>
        </div>
      </div>
    </div>
  );
}
