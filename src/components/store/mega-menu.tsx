import Image from "next/image";
import Link from "next/link";
import type { CategorySummary } from "@/modules/catalog/types";

/**
 * Mega-menu au survol (CSS pur via `group`/`group-hover`, pas de JS) — inspiré
 * du mega-menu Gymshark : colonnes par univers + une tuile promo, mais adapté
 * au principe NXT "un seul shop, deux univers" plutôt qu'une segmentation
 * Femmes/Hommes.
 */
export function MegaMenu({
  clothingCategories,
  nutritionCategories,
}: {
  clothingCategories: CategorySummary[];
  nutritionCategories: CategorySummary[];
}) {
  return (
    <div className="group static">
      <Link
        href="/shop"
        className="flex items-center text-sm font-semibold uppercase tracking-wide text-ink/80 transition-colors hover:text-ink"
      >
        Shop
      </Link>

      <div className="invisible absolute inset-x-0 top-full border-t border-line bg-paper opacity-0 shadow-[0_24px_48px_-16px_rgba(0,0,0,0.15)] transition-all duration-150 group-hover:visible group-hover:opacity-100">
        <div className="nxt-container grid grid-cols-[1fr_1fr_1.2fr] gap-10 py-10">
          <div>
            <p className="mb-4 text-xs font-semibold uppercase tracking-[0.2em] text-muted">Clothing</p>
            <ul className="flex flex-col gap-3">
              {clothingCategories.map((cat) => (
                <li key={cat.id}>
                  <Link href={`/shop/${cat.slug}`} className="text-sm font-medium text-ink hover:text-volt-ink">
                    {cat.name}
                  </Link>
                </li>
              ))}
              <li>
                <Link href="/shop/clothing" className="text-sm font-semibold text-ink underline underline-offset-4">
                  Tout Clothing
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <p className="mb-4 text-xs font-semibold uppercase tracking-[0.2em] text-muted">Nutrition</p>
            <ul className="flex flex-col gap-3">
              {nutritionCategories.map((cat) => (
                <li key={cat.id}>
                  <Link href={`/shop/${cat.slug}`} className="text-sm font-medium text-ink hover:text-volt-ink">
                    {cat.name}
                  </Link>
                </li>
              ))}
              <li>
                <Link href="/shop/nutrition" className="text-sm font-semibold text-ink underline underline-offset-4">
                  Tout Nutrition
                </Link>
              </li>
            </ul>
          </div>

          <Link href="/collections/archive-001" className="group/tile relative overflow-hidden rounded-xl bg-ink">
            <div className="relative aspect-[16/9]">
              <Image
                src="https://picsum.photos/seed/nxt-mega-menu/800/450"
                alt="Archive 001"
                fill
                className="object-cover opacity-70 transition-transform duration-500 group-hover/tile:scale-105"
              />
            </div>
            <div className="absolute inset-0 flex flex-col justify-end p-5">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-volt">Nouveau drop</p>
              <p className="font-display text-xl font-black text-paper">Archive 001</p>
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}
