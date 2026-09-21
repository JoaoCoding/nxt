import Link from "next/link";
import Image from "next/image";
import { SITE_NAME } from "@/lib/constants";
import { getCurrentCart, getCartItemCount } from "@/modules/cart/service";
import { listCategories } from "@/modules/catalog/queries";
import { HeaderClient } from "./header-client";
import { MegaMenu } from "./mega-menu";

const SECONDARY_LINKS = [
  { label: "Nouveautés", href: "/new" },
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

  const clothing = clothingCategories.filter((c) => c.parentId);
  const nutrition = nutritionCategories.filter((c) => c.parentId);
  const rail = [...clothing.slice(0, 5), ...nutrition.slice(0, 5)];

  return (
    <header className="sticky top-0 z-50 bg-paper">
      {/* Bandeau promo — présent sur les deux références */}
      <div className="bg-ink py-2 text-center">
        <p className="text-[11px] font-medium text-paper">Livraison offerte dès 70 € — retours sous 30 jours</p>
      </div>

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

        {/* Navigation principale */}
        <nav className="nxt-container hidden items-center gap-7 pb-3 lg:flex">
          <MegaMenu clothingCategories={clothing} nutritionCategories={nutrition} />
          {SECONDARY_LINKS.map((link) => (
            <Link key={link.href} href={link.href} className="text-sm font-medium text-ink transition-opacity hover:opacity-60">
              {link.label}
            </Link>
          ))}
        </nav>
      </div>

      {/* Rail de catégories à vignettes — l'élément signature d'ESN */}
      {rail.length > 0 && (
        <div className="border-b border-line bg-paper">
          <div className="nxt-container flex gap-5 overflow-x-auto py-4">
            {rail.map((cat) => (
              <Link key={cat.id} href={`/shop/${cat.slug}`} className="group flex w-20 shrink-0 flex-col items-center gap-2">
                <div className="relative h-20 w-20 overflow-hidden rounded-xl bg-bone">
                  {cat.imageUrl ? (
                    <Image src={cat.imageUrl} alt="" fill sizes="80px" className="object-cover transition-transform duration-300 group-hover:scale-105" />
                  ) : (
                    <span className="flex h-full items-center justify-center text-[11px] font-semibold text-muted">
                      {cat.kind === "nutrition" ? "NUT" : "CLO"}
                    </span>
                  )}
                </div>
                <span className="text-center text-[11px] font-medium leading-tight text-ink">{cat.name}</span>
              </Link>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
