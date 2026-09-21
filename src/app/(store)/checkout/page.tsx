import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Image from "next/image";
import { CheckoutForm } from "@/components/store/checkout-form";
import { formatMoney } from "@/lib/money";
import { buildMetadata } from "@/lib/seo/metadata";
import { computeCartTotals } from "@/modules/cart/pricing";
import { getCartLines } from "@/modules/cart/queries";
import { getCurrentCart } from "@/modules/cart/service";
import { DISCOUNT_COOKIE } from "@/lib/constants";
import { getShippingSettings } from "@/modules/content/settings";

export const metadata: Metadata = buildMetadata({
  title: "Checkout",
  description: "Finalisez votre commande NXT.",
  path: "/checkout",
  seo: { noIndex: true },
});

export default async function CheckoutPage() {
  const { cartId, customerId } = await getCurrentCart();
  const cookieStore = await cookies();
  const discountCode = cookieStore.get(DISCOUNT_COOKIE)?.value ?? null;

  const [lines, totals] = await Promise.all([
    getCartLines(cartId),
    computeCartTotals(cartId, { discountCode, customerId }),
  ]);

  if (lines.length === 0) redirect("/cart");

  const shipping = await getShippingSettings();
  const freeShipping = totals.freeShippingThresholdCents <= totals.subtotalCents;
  const standardShipping = freeShipping ? 0 : shipping.standardCents;
  const expressShipping = shipping.expressCents;

  return (
    <div className="nxt-container grid gap-12 py-10 md:py-16 lg:grid-cols-[1fr_420px]">
      <div>
        <h1 className="mb-8 nxt-display text-3xl">Checkout</h1>
        <CheckoutForm
          standardShippingCents={standardShipping}
          expressShippingCents={expressShipping}
          standardDelay={shipping.standardDelay}
          expressDelay={shipping.expressDelay}
          expressEnabled={shipping.expressEnabled}
          discountCode={totals.discountCode}
        />
      </div>

      <div className="h-fit border border-line p-6">
        <h2 className="mb-4 nxt-display text-lg">Résumé</h2>
        <div className="flex flex-col gap-4">
          {lines.map((line) => (
            <div key={line.itemId} className="flex items-center gap-3">
              <div className="relative h-14 w-12 shrink-0 overflow-hidden bg-bone">
                {line.imageUrl && <Image src={line.imageUrl} alt={line.productName} fill className="object-cover" />}
                <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center bg-ink text-[10px] font-bold text-paper">
                  {line.quantity}
                </span>
              </div>
              <div className="flex-1 text-sm">
                <p className="font-medium">{line.productName}</p>
                {line.variantTitle && <p className="text-xs text-muted">{line.variantTitle}</p>}
              </div>
              <span className="text-sm font-semibold">{formatMoney(line.priceCents * line.quantity)}</span>
            </div>
          ))}
        </div>

        <dl className="mt-6 flex flex-col gap-2 border-t border-line pt-4 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted">Sous-total</dt>
            <dd>{formatMoney(totals.subtotalCents)}</dd>
          </div>
          {totals.discountCents > 0 && (
            <div className="flex justify-between text-success">
              <dt>Réduction</dt>
              <dd>-{formatMoney(totals.discountCents)}</dd>
            </div>
          )}
          <div className="flex justify-between">
            <dt className="text-muted">Livraison</dt>
            <dd>{totals.shippingCents === 0 ? "Gratuite" : formatMoney(totals.shippingCents)}</dd>
          </div>
          <div className="mt-2 flex justify-between border-t border-line pt-3 text-base font-semibold">
            <dt>Total</dt>
            <dd>{formatMoney(totals.totalCents)}</dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
