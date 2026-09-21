import Link from "next/link";
import { SITE_NAME } from "@/lib/constants";
import { getCurrentCart, getCartItemCount } from "@/modules/cart/service";
import { listCategories } from "@/modules/catalog/queries";
import { getAnnouncement } from "@/modules/content/settings";
import { AnnouncementBar } from "./announcement-bar";
import { HeaderClient } from "./header-client";
import { MegaMenu } from "./mega-menu";

const SECONDARY_LINKS = [
  { label: "Nouveautés", href: "/new" },
  { label: "Collections", href: "/collections" },
  { label: "Performance", href: "/performance" },
  { label: "About", href: "/about" },
] as const;

export async function Header() {
  const [{ cartId }, clothingCategories, nutritionCategories, announcement] = await Promise.all([
    getCurrentCart(),
    listCategories("clothing"),
    listCategories("nutrition"),
    getAnnouncement(),
  ]);
  const count = await getCartItemCount(cartId);

  const clothing = clothingCategories.filter((c) => c.parentId);
  const nutrition = nutritionCategories.filter((c) => c.parentId);

  return (
    <header className="sticky top-0 z-50 bg-paper">
      {/* Bandeau d'annonce — éditable depuis Admin → Contenus */}
      {announcement.enabled && announcement.messages.length > 0 && (
        <AnnouncementBar messages={announcement.messages} rotateSeconds={announcement.rotateSeconds} />
      )}

      <div className="border-b border-line">
        <div className="nxt-container flex h-16 items-center gap-6 md:h-20">
          <Link href="/" className="nxt-campaign shrink-0 text-2xl md:text-3xl">
            {SITE_NAME}
          </Link>

          <HeaderClient
            cartCount={count}
            clothingCategories={clothing}
            nutritionCategories={nutrition}
            secondaryLinks={SECONDARY_LINKS}
          />
        </div>

        <nav className="nxt-container hidden items-center gap-7 pb-3 lg:flex">
          <MegaMenu clothingCategories={clothing} nutritionCategories={nutrition} />
          {SECONDARY_LINKS.map((link) => (
            <Link key={link.href} href={link.href} className="text-sm font-medium text-ink transition-opacity hover:opacity-60">
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
