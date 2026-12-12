import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { CheckoutLineControls } from "@/components/store/checkout-line-controls";
import { CheckoutForm } from "@/components/store/checkout-form";
import { CheckoutSecurityNote } from "@/components/store/checkout-chrome";
import { DiscountForm } from "@/components/store/discount-form";
import { formatMoney } from "@/lib/money";
import { buildMetadata } from "@/lib/seo/metadata";
import { computeCartTotals } from "@/modules/cart/pricing";
import { getCartLines } from "@/modules/cart/queries";
import { getCurrentCart } from "@/modules/cart/service";
import { DISCOUNT_COOKIE } from "@/lib/constants";
import { getShippingSettings } from "@/modules/content/settings";
import { getCheckoutProfile } from "@/modules/customers/queries";

export const metadata: Metadata = buildMetadata({
  title: "Paiement",
  description: "Finalisez votre commande NXT.",
  path: "/checkout",
  seo: { noIndex: true },
});

export default async function CheckoutPage() {
  const { cartId, customerId } = await getCurrentCart();
  const cookieStore = await cookies();
  const discountCode = cookieStore.get(DISCOUNT_COOKIE)?.value ?? null;

  const [lines, totals, profile] = await Promise.all([
    getCartLines(cartId),
    computeCartTotals(cartId, { discountCode, customerId }),
    customerId ? getCheckoutProfile(customerId) : Promise.resolve(null),
  ]);

  if (lines.length === 0) redirect("/cart");

  const shipping = await getShippingSettings();
  const freeShipping = totals.freeShippingThresholdCents <= totals.subtotalCents;
  const standardShipping = freeShipping ? 0 : shipping.standardCents;
  const expressShipping = shipping.expressCents;

  return (
    <div className="nxt-container py-10 md:py-14">
      <Link href="/cart" className="nxt-focus mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink">
        <ArrowLeft size={16} strokeWidth={2} />
        Retour au panier
      </Link>

      <div className="grid gap-8 lg:grid-cols-[1fr_360px] lg:items-start lg:gap-12">
        <div className="rounded-2xl border border-line bg-paper p-6 shadow-sm md:p-8">
          <h1 className="mb-6 nxt-display text-2xl md:text-3xl">Votre commande</h1>
          <div className="flex flex-col gap-6">
            {lines.map((line) => (
              <div key={line.itemId} className="flex items-start gap-5">
                <div className="relative h-28 w-24 shrink-0">
                  <div className="h-full w-full overflow-hidden rounded-xl bg-bone">
                    {line.imageUrl && <Image src={line.imageUrl} alt={line.productName} fill sizes="96px" className="object-cover" />}
                  </div>
                  <span className="absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full bg-ink text-xs font-bold text-paper ring-2 ring-paper">
                    {line.quantity}
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-base font-semibold">{line.productName}</p>
                  {line.variantTitle && <p className="mt-0.5 text-sm text-muted">{line.variantTitle}</p>}
                  <CheckoutLineControls itemId={line.itemId} quantity={line.quantity} availableStock={line.availableStock} />
                </div>
                <span className="shrink-0 text-base font-bold">{formatMoney(line.priceCents * line.quantity)}</span>
              </div>
            ))}
          </div>

          <div className="mt-6 border-t border-line pt-6">
            <DiscountForm appliedCode={totals.discountCode} error={totals.discountError} />
          </div>

          <dl className="mt-6 flex flex-col gap-2 border-t border-line pt-6 text-sm">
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
            <div className="mt-1 flex justify-between border-t border-line pt-3 text-lg font-bold">
              <dt>Total</dt>
              <dd>{formatMoney(totals.totalCents)}</dd>
            </div>
          </dl>
        </div>

        <div className="flex flex-col gap-4 rounded-2xl border border-line bg-paper p-5 shadow-sm lg:sticky lg:top-8">
          <CheckoutForm
            standardShippingCents={standardShipping}
            expressShippingCents={expressShipping}
            standardDelay={shipping.standardDelay}
            expressDelay={shipping.expressDelay}
            expressEnabled={shipping.expressEnabled}
            discountCode={totals.discountCode}
            savedEmail={profile?.email ?? null}
            savedAddresses={profile?.addresses ?? []}
          />
          <CheckoutSecurityNote />
        </div>
      </div>
    </div>
  );
}
