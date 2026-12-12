import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SITE_NAME } from "@/lib/constants";
import CgvPage, { metadata as cgvMeta } from "@/app/(store)/pages/cgv/page";
import ConfidentialitePage, { metadata as confidentialiteMeta } from "@/app/(store)/pages/confidentialite/page";
import ContactPage, { metadata as contactMeta } from "@/app/(store)/pages/contact/page";
import CookiesPage, { metadata as cookiesMeta } from "@/app/(store)/pages/cookies/page";
import LivraisonPage, { metadata as livraisonMeta } from "@/app/(store)/pages/livraison/page";
import MentionsLegalesPage, { metadata as mentionsMeta } from "@/app/(store)/pages/mentions-legales/page";
import RetoursPage, { metadata as retoursMeta } from "@/app/(store)/pages/retours/page";

/**
 * Pages légales pendant la pré-ouverture. Le proxy réécrit /pages/<slug>
 * vers cette route : même contenu que la boutique, mais SANS l'en-tête,
 * le menu, la recherche ni le panier, pour ne laisser aucune porte d'entrée
 * vers le catalogue. L'adresse affichée reste /pages/<slug>.
 */
const PAGES: Record<string, { Component: () => React.ReactNode; metadata: Metadata }> = {
  cgv: { Component: CgvPage, metadata: cgvMeta },
  confidentialite: { Component: ConfidentialitePage, metadata: confidentialiteMeta },
  contact: { Component: ContactPage, metadata: contactMeta },
  cookies: { Component: CookiesPage, metadata: cookiesMeta },
  livraison: { Component: LivraisonPage, metadata: livraisonMeta },
  "mentions-legales": { Component: MentionsLegalesPage, metadata: mentionsMeta },
  retours: { Component: RetoursPage, metadata: retoursMeta },
};

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  return PAGES[slug]?.metadata ?? {};
}

export default async function PrelaunchLegalPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = PAGES[slug];
  if (!page) notFound();
  const { Component } = page;

  return (
    <div className="flex min-h-svh flex-col">
      <header className="bg-ink">
        <div className="nxt-container flex items-center justify-between py-5">
          <Link href="/" aria-label={`${SITE_NAME} — retour à l'accueil`}>
            <Image src="/logo-white.png" alt={SITE_NAME} width={528} height={147} className="h-6 w-auto" />
          </Link>
          <Link href="/" className="text-[11px] font-semibold uppercase tracking-[0.18em] text-paper/70 hover:text-paper">
            ← Retour
          </Link>
        </div>
      </header>
      <main className="flex-1">
        <Component />
      </main>
      <footer className="border-t border-line">
        <nav className="nxt-container flex flex-wrap gap-x-5 gap-y-2 py-6 text-xs text-muted">
          <span>© {new Date().getFullYear()} {SITE_NAME}</span>
          <Link href="/pages/mentions-legales" className="hover:text-ink">Mentions légales</Link>
          <Link href="/pages/confidentialite" className="hover:text-ink">Confidentialité</Link>
          <Link href="/pages/cgv" className="hover:text-ink">CGV</Link>
          <Link href="/pages/contact" className="hover:text-ink">Contact</Link>
        </nav>
      </footer>
    </div>
  );
}
