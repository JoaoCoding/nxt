import { CheckoutFooter, CheckoutHeader } from "@/components/store/checkout-chrome";

/**
 * Le tunnel de paiement (/checkout, /checkout/success) remplace le header et
 * le footer complets du site par un habillage minimal, pour ne pas distraire
 * du paiement : pas de nav, pas de recherche, pas de panier.
 */
export default function CheckoutLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <CheckoutHeader />
      <main className="flex-1 bg-bone">{children}</main>
      <CheckoutFooter />
    </>
  );
}
