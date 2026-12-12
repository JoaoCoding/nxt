import Image from "next/image";
import Link from "next/link";
import { getNutritionEnabled } from "@/modules/content/settings";
import { SITE_NAME, SITE_TAGLINE, SOCIAL_LINKS } from "@/lib/constants";

const ALL_COLUMNS = [
  {
    title: "Boutique",
    links: [
      { label: "Vêtements", href: "/shop/clothing" },
      { label: "Nutrition", href: "/shop/nutrition" },
      { label: "Nouveautés", href: "/new" },
      { label: "Collections", href: "/collections" },
    ],
  },
  {
    title: "Aide",
    links: [
      { label: "Livraison", href: "/pages/livraison" },
      { label: "Retours", href: "/pages/retours" },
      { label: "Guide des tailles", href: "/pages/guide-tailles" },
      { label: "Contact", href: "/pages/contact" },
    ],
  },
  {
    title: "NXT",
    links: [
      { label: "À propos", href: "/about" },
      { label: "Performance", href: "/performance" },
      { label: "Mon compte", href: "/account" },
    ],
  },
];

export async function Footer() {
  const nutritionEnabled = await getNutritionEnabled();
  const hiddenHrefs = nutritionEnabled ? [] : ["/shop/nutrition", "/performance"];
  const columns = ALL_COLUMNS.map((col) => ({ ...col, links: col.links.filter((l) => !hiddenHrefs.includes(l.href)) }));

  return (
    <footer className="border-t border-line bg-ink text-paper">
      <div className="nxt-container grid grid-cols-2 gap-10 py-16 md:grid-cols-4 lg:py-20">
        <div className="col-span-2 md:col-span-1">
          <Image src="/logo-white.png" alt={SITE_NAME} width={528} height={147} className="h-8 w-auto" />
          <p className="mt-3 max-w-[22ch] text-sm text-paper/60">{SITE_TAGLINE}</p>
          <div className="mt-6 flex gap-3">
            <a
              href={SOCIAL_LINKS.instagram}
              target="_blank"
              rel="noreferrer"
              aria-label="Instagram"
              className="nxt-focus flex h-11 w-11 items-center justify-center text-paper/60 transition-all duration-200 hover:scale-125 hover:text-paper"
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <rect x="3" y="3" width="18" height="18" rx="5" />
                <circle cx="12" cy="12" r="4" />
                <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
              </svg>
            </a>
            <a
              href={SOCIAL_LINKS.tiktok}
              target="_blank"
              rel="noreferrer"
              aria-label="TikTok"
              className="nxt-focus flex h-11 w-11 items-center justify-center text-paper/60 transition-all duration-200 hover:scale-125 hover:text-paper"
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
                <path d="M16.6 3c.3 2.3 1.7 3.9 3.9 4.1v3a7 7 0 0 1-3.8-1.2v6.2a5.6 5.6 0 1 1-5.6-5.6c.3 0 .6 0 .9.1v3.1a2.6 2.6 0 1 0 1.7 2.4V3h2.9z" />
              </svg>
            </a>
          </div>
        </div>

        {columns.map((col) => (
          <div key={col.title}>
            <h3 className="mb-4 text-xs font-semibold uppercase tracking-wider text-paper/50">{col.title}</h3>
            <ul className="flex flex-col gap-3">
              {col.links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="text-sm text-paper/80 transition-colors hover:text-paper">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="border-t border-paper/10">
        <div className="nxt-container flex flex-col gap-2 py-6 text-xs text-paper/50 md:flex-row md:items-center md:justify-between">
          <p>
            © {new Date().getFullYear()} {SITE_NAME}. Tous droits réservés.
          </p>
          <div className="flex gap-4">
            <Link href="/pages/mentions-legales" className="hover:text-paper">
              Mentions légales
            </Link>
            <Link href="/pages/confidentialite" className="hover:text-paper">
              Confidentialité
            </Link>
            <Link href="/pages/cgv" className="hover:text-paper">
              CGV
            </Link>
            <Link href="/pages/cookies" className="hover:text-paper">
              Cookies
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
