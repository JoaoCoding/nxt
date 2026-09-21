import Link from "next/link";
import { SITE_NAME } from "@/lib/constants";
import { getCurrentCart, getCartItemCount } from "@/modules/cart/service";
import { listCategories } from "@/modules/catalog/queries";
import { HeaderClient } from "./header-client";
import { MegaMenu } from "./mega-menu";

const SECONDARY_LINKS = [
  { label: "New", href: "/new" },
  { label: "Collections", href: "/collections" },
  { label: "Performance", href: "/performance" },
  { label: "About", href: "/about" },
] as const;

export async function Header() {
  const [{ cartId }, clothingCategories, nutritionCategories] = await Promise.all([
    getCurrentCart(),
    listCategories("clothing"),
    listCategories("nutrition"),
  ]);
  const count = await getCartItemCount(cartId);

  const topLevelClothing = clothingCategories.filter((c) => c.parentId);
  const topLevelNutrition = nutritionCategories.filter((c) => c.parentId);

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-paper">
      <div className="nxt-container flex h-16 items-center justify-between md:h-20">
        <Link href="/" className="font-display text-2xl font-black tracking-tight md:text-3xl">
          {SITE_NAME}
        </Link>

        <nav className="hidden items-center gap-8 lg:flex">
          <MegaMenu clothingCategories={topLevelClothing} nutritionCategories={topLevelNutrition} />
          {SECONDARY_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-sm font-semibold uppercase tracking-wide text-ink/80 transition-colors hover:text-ink"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <HeaderClient
          cartCount={count}
          clothingCategories={topLevelClothing}
          nutritionCategories={topLevelNutrition}
          secondaryLinks={SECONDARY_LINKS}
        />
      </div>
    </header>
  );
}
