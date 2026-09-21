import Link from "next/link";
import { NAV_LINKS, SITE_NAME } from "@/lib/constants";
import { getOrCreateCart, getCartItemCount } from "@/modules/cart/service";
import { HeaderClient } from "./header-client";

export async function Header() {
  const { cartId } = await getOrCreateCart();
  const count = await getCartItemCount(cartId);

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-paper/90 backdrop-blur-md">
      <div className="nxt-container flex h-16 items-center justify-between md:h-20">
        <Link href="/" className="font-display text-2xl font-black tracking-tight md:text-3xl">
          {SITE_NAME}
        </Link>

        <nav className="hidden items-center gap-8 lg:flex">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-sm font-semibold uppercase tracking-wide text-ink/80 transition-colors hover:text-ink"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <HeaderClient cartCount={count} />
      </div>
    </header>
  );
}
