import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { ButtonLink } from "@/components/ui/button";
import { CartLineRow } from "@/components/store/cart-line-row";
import { DiscountForm } from "@/components/store/discount-form";
import { formatMoney } from "@/lib/money";
import { buildMetadata } from "@/lib/seo/metadata";
import { computeCartTotals } from "@/modules/cart/pricing";
import { getCartLines } from "@/modules/cart/queries";
import { getCurrentCart } from "@/modules/cart/service";
import { DISCOUNT_COOKIE } from "@/lib/constants";

export const metadata: Metadata = buildMetadata({
  title: "Panier",
  description: "Votre panier NXT.",
  path: "/cart",
});

export default async function CartPage() {
  const { cartId, customerId } = await getCurrentCart();
  const cookieStore = await cookies();
  const discountCode = cookieStore.get(DISCOUNT_COOKIE)?.value ?? null;

  const [lines, totals] = await Promise.all([
    getCartLines(cartId),
    computeCartTotals(cartId, { discountCode, customerId }),
  ]);

  if (lines.length === 0) {
    return (
      <div className="nxt-container flex flex-col items-center justify-center py-32 text-center">
        <h1 className="nxt-display text-3xl">Votre panier est vide</h1>
        <p className="mt-2 text-muted">Découvrez la dernière collection NXT.</p>
        <ButtonLink href="/shop" variant="accent" className="mt-6">
          Continuer mes achats
        </ButtonLink>
      </div>
    );
  }

  const remainingForFreeShipping = totals.freeShippingThresholdCents - totals.subtotalCents;

  return (
    <div className="nxt-container py-10 md:py-16">
      <h1 className="mb-8 nxt-display text-4xl">Panier</h1>

      <div className="grid gap-12 lg:grid-cols-[1fr_360px]">
        <div>
          {lines.map((line) => (
            <CartLineRow key={line.itemId} line={line} />
          ))}
        </div>

        <div className="h-fit border border-line p-6">
          {remainingForFreeShipping > 0 ? (
            <p className="mb-4 bg-bone px-3 py-2 text-xs text-muted">
              Plus que <strong>{formatMoney(remainingForFreeShipping)}</strong> pour la livraison gratuite.
            </p>
          ) : (
            <p className="mb-4 bg-ink px-3 py-2 text-xs font-semibold uppercase tracking-wide text-paper">Livraison gratuite débloquée</p>
          )}

          <div className="mb-4">
            <DiscountForm appliedCode={totals.discountCode} error={totals.discountError} />
          </div>

          <dl className="flex flex-col gap-2 text-sm">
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
            {totals.taxCents > 0 && (
              <div className="flex justify-between text-xs text-muted">
                <dt>dont TVA</dt>
                <dd>{formatMoney(totals.taxCents)}</dd>
              </div>
            )}
            <div className="mt-2 flex justify-between border-t border-line pt-3 text-base font-semibold">
              <dt>Total</dt>
              <dd>{formatMoney(totals.totalCents)}</dd>
            </div>
          </dl>

          <ButtonLink href="/checkout" variant="primary" size="lg" className="mt-6 w-full">
            Passer commande
          </ButtonLink>
          <Link href="/shop" className="mt-3 block text-center text-xs font-semibold uppercase tracking-wide text-muted hover:text-ink">
            Continuer mes achats
          </Link>
        </div>
      </div>
    </div>
  );
}
