import Link from "next/link";
import { SITE_NAME, SITE_TAGLINE, SOCIAL_LINKS } from "@/lib/constants";

const columns = [
  {
    title: "Shop",
    links: [
      { label: "Clothing", href: "/shop/clothing" },
      { label: "Nutrition", href: "/shop/nutrition" },
      { label: "New Drops", href: "/new" },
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
      { label: "About", href: "/about" },
      { label: "Performance", href: "/performance" },
      { label: "Mon compte", href: "/account" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="border-t border-line bg-ink text-paper">
      <div className="nxt-container grid grid-cols-2 gap-10 py-16 md:grid-cols-4 lg:py-20">
        <div className="col-span-2 md:col-span-1">
          <span className="font-display text-3xl font-black tracking-tight">{SITE_NAME}</span>
          <p className="mt-3 max-w-[22ch] text-sm text-paper/60">{SITE_TAGLINE}</p>
          <div className="mt-6 flex gap-3">
            <a
              href={SOCIAL_LINKS.instagram}
              target="_blank"
              rel="noreferrer"
              className="nxt-focus rounded-full border border-paper/20 px-4 py-2 text-xs font-semibold uppercase tracking-wide hover:border-paper/60"
            >
              Instagram
            </a>
            <a
              href={SOCIAL_LINKS.tiktok}
              target="_blank"
              rel="noreferrer"
              className="nxt-focus rounded-full border border-paper/20 px-4 py-2 text-xs font-semibold uppercase tracking-wide hover:border-paper/60"
            >
              TikTok
            </a>
          </div>
        </div>

        {columns.map((col) => (
          <div key={col.title}>
            <h3 className="mb-4 text-xs font-semibold uppercase tracking-wider text-paper/50">{col.title}</h3>
            <ul className="flex flex-col gap-3">
              {col.links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="text-sm text-paper/80 transition-colors hover:text-volt">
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
          </div>
        </div>
      </div>
    </footer>
  );
}
