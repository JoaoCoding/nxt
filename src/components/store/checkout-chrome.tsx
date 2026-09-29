import Image from "next/image";
import Link from "next/link";
import { Lock } from "lucide-react";
import { SITE_NAME } from "@/lib/constants";

/**
 * En-tête minimal du tunnel de paiement : juste le logo, sans navigation ni
 * panier, pour ne pas distraire du paiement (registre Shopify Checkout).
 */
export function CheckoutHeader() {
  return (
    <header className="flex items-center justify-center bg-ink py-6">
      <Link href="/" aria-label={SITE_NAME}>
        <Image src="/logo-white.png" alt={SITE_NAME} width={528} height={147} priority className="h-7 w-auto" />
      </Link>
    </header>
  );
}

export function CheckoutSecurityNote() {
  return (
    <p className="flex items-center justify-center gap-1.5 text-xs text-muted">
      <Lock size={12} strokeWidth={2} />
      Paiement sécurisé par Stripe
    </p>
  );
}

export function CheckoutFooter() {
  return (
    <footer className="border-t border-line py-6">
      <div className="nxt-container flex flex-col items-center gap-3 text-xs text-muted sm:flex-row sm:justify-between">
        <p>
          © {new Date().getFullYear()} {SITE_NAME}. Tous droits réservés.
        </p>
        <div className="flex gap-4">
          <Link href="/pages/mentions-legales" className="hover:text-ink">
            Mentions légales
          </Link>
          <Link href="/pages/confidentialite" className="hover:text-ink">
            Confidentialité
          </Link>
          <Link href="/pages/cgv" className="hover:text-ink">
            CGV
          </Link>
        </div>
      </div>
    </footer>
  );
}
