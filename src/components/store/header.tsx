import Image from "next/image";
import Link from "next/link";
import { SITE_NAME } from "@/lib/constants";
import { getCurrentCart, getCartItemCount } from "@/modules/cart/service";
import { listCategories } from "@/modules/catalog/queries";
import { getAnnouncement, getNutritionEnabled } from "@/modules/content/settings";
import { stripNutritionFromAnnouncement } from "@/modules/content/nutrition";
import { AnnouncementBar } from "./announcement-bar";
import { HeaderClient } from "./header-client";
import { MegaMenu } from "./mega-menu";

const SECONDARY_LINKS = [
  { label: "Nouveautés", href: "/new" },
] as const;

export async function Header() {
  const [{ cartId }, clothingCategories, nutritionCategories, announcementRaw, nutritionEnabled] = await Promise.all([
    getCurrentCart(),
    listCategories("clothing"),
    listCategories("nutrition"),
    getAnnouncement(),
    getNutritionEnabled(),
  ]);
  const announcement = nutritionEnabled ? announcementRaw : await stripNutritionFromAnnouncement(announcementRaw);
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
          <Link href="/" aria-label={SITE_NAME} className="nxt-focus shrink-0">
            <Image src="/logo.png" alt={SITE_NAME} width={528} height={147} priority className="h-6 w-auto md:h-8" />
          </Link>

          <HeaderClient
            cartCount={count}
            clothingCategories={clothing}
            nutritionCategories={nutrition}
            showNutrition={nutritionEnabled}
            secondaryLinks={SECONDARY_LINKS}
          />
        </div>

        <nav className="nxt-container hidden items-center gap-7 pb-3 lg:flex">
          <MegaMenu clothingCategories={clothing} nutritionCategories={nutrition} showNutrition={nutritionEnabled} />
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
