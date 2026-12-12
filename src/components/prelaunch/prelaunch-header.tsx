"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";

/**
 * En-tête fixe de la page de pré-ouverture. Transparent sur la photo du haut,
 * fond noir flouté dès qu'on défile (sinon il passait à moitié sous la barre
 * d'onglets du navigateur). Une fois l'écran d'accueil passé, un bouton ramène
 * au formulaire d'inscription.
 */
export function PrelaunchHeader({ siteName }: { siteName: string }) {
  const [scrolled, setScrolled] = useState(false);
  const [pastHero, setPastHero] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 8);
      setPastHero(window.scrollY > window.innerHeight * 0.8);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 pt-[env(safe-area-inset-top)] transition-[background-color,border-color,backdrop-filter] duration-300",
        scrolled ? "border-b border-paper/10! bg-ink/80 backdrop-blur-xl" : "border-b border-transparent! bg-transparent"
      )}
    >
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between px-5 md:h-20 md:px-12">
        <a href="#" aria-label={`${siteName} — haut de page`}>
          <Image src="/logo-white.png" alt={siteName} width={528} height={147} priority className="h-6 w-auto md:h-7" />
        </a>
        {pastHero ? (
          <a
            href="#inscription"
            className="nxt-focus inline-flex h-9 items-center rounded-full bg-paper px-4 text-[11px] font-bold uppercase tracking-[0.12em] text-ink transition hover:bg-mist"
          >
            Je veux un accès
          </a>
        ) : (
          <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-paper/60">Pré-ouverture</span>
        )}
      </div>
    </header>
  );
}
