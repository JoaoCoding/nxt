import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Countdown } from "@/components/store/countdown";
import { PrelaunchSignup } from "@/components/prelaunch/prelaunch-signup";
import { PRELAUNCH_PUBLIC_COUNT_MIN } from "@/lib/prelaunch";
import { getPrelaunchConfig, upcomingOpening } from "@/modules/prelaunch/settings";
import { NEWSLETTER_DISCOUNT_PERCENT, SITE_NAME, SOCIAL_LINKS } from "@/lib/constants";
import { countPrelaunchSignups } from "@/modules/prelaunch/service";
import heroImage from "../../../../public/prelaunch/tee-rack.jpg";

// Compteur d'inscrits et date d'ouverture lus à chaque visite.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { absolute: `${SITE_NAME} — Bientôt` },
  description: `Le premier drop ${SITE_NAME} se prépare. Inscris-toi : accès avant le public et −${NEWSLETTER_DISCOUNT_PERCENT} % sur ta première commande.`,
  openGraph: {
    title: `${SITE_NAME} — Bientôt`,
    description: `Archive 001. Accès avant le public et −${NEWSLETTER_DISCOUNT_PERCENT} % pour les inscrits.`,
    images: [{ url: "/prelaunch/tee-rack.jpg", width: 2000, height: 1116 }],
  },
};

function formatOpening(iso: string) {
  return new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "2-digit", timeZone: "Europe/Paris" }).format(new Date(iso));
}

async function safeCount(): Promise<number> {
  try {
    return await countPrelaunchSignups();
  } catch {
    return 0; // Supabase indisponible : la page reste utilisable, sans compteur.
  }
}

export default async function PrelaunchPage() {
  const opensAt = upcomingOpening(await getPrelaunchConfig());
  const count = await safeCount();
  const year = new Date().getFullYear();

  return (
    <div className="relative isolate flex min-h-svh flex-col overflow-hidden bg-ink text-paper">
      <Image
        src={heroImage}
        alt=""
        fill
        priority
        placeholder="blur"
        sizes="100vw"
        className="-z-20 scale-110 object-cover object-[68%_50%] blur-[6px] brightness-[0.55] md:object-center"
      />
      {/* Dégradé : le texte reste lisible quelle que soit la photo. */}
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink via-ink/70 to-ink/20 md:bg-gradient-to-r md:from-ink md:via-ink/75 md:to-transparent" />

      <header className="mx-auto flex w-full max-w-7xl items-center justify-between px-5 pt-6 md:px-12 md:pt-8">
        <Image src="/logo-white.png" alt={SITE_NAME} width={528} height={147} priority className="h-6 w-auto md:h-7" />
        <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-paper/60">Pré-ouverture</span>
      </header>

      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col justify-end px-5 pb-10 pt-24 md:justify-center md:px-12 md:pb-16">
        <div className="max-w-xl">
          <p className="animate-fade-up text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">Archive 001</p>
          <h1 className="animate-fade-up mt-4 text-[44px] font-black uppercase leading-[0.92] tracking-tight [animation-delay:80ms] sm:text-6xl md:text-7xl">
            {opensAt ? (
              <>
                Ouverture
                <br />
                le {formatOpening(opensAt)}.
              </>
            ) : (
              <>
                Le premier drop
                <br />
                arrive.
              </>
            )}
          </h1>
          <p className="animate-fade-up mt-5 max-w-md text-base leading-relaxed text-paper/75 [animation-delay:160ms] md:text-lg">
            Vêtements techniques et essentiels lifestyle, pensés pour ceux qui progressent.{" "}
            <strong className="font-semibold text-paper">Les inscrits entrent avant tout le monde.</strong>
          </p>

          {opensAt && (
            <div className="animate-fade-up mt-7 [animation-delay:220ms]">
              <Countdown target={opensAt} />
            </div>
          )}

          {count >= PRELAUNCH_PUBLIC_COUNT_MIN && (
            <p className="animate-fade-up mt-6 text-sm text-paper/70 [animation-delay:240ms]">
              <span className="font-bold text-paper">{count.toLocaleString("fr-FR")}</span> personnes attendent déjà l&apos;ouverture.
            </p>
          )}

          <div className="animate-fade-up mt-8 [animation-delay:280ms]">
            <PrelaunchSignup />
          </div>
        </div>
      </main>

      <footer className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-paper/10! px-5 py-5 text-[11px] text-paper/45 md:px-12">
        <p>© {year} {SITE_NAME}</p>
        <nav className="flex flex-wrap gap-x-5 gap-y-2">
          <a href={SOCIAL_LINKS.instagram} target="_blank" rel="noreferrer" className="hover:text-paper">
            Instagram
          </a>
          <a href={SOCIAL_LINKS.tiktok} target="_blank" rel="noreferrer" className="hover:text-paper">
            TikTok
          </a>
          <Link href="/pages/mentions-legales" className="hover:text-paper">
            Mentions légales
          </Link>
          <Link href="/pages/confidentialite" className="hover:text-paper">
            Confidentialité
          </Link>
        </nav>
      </footer>
    </div>
  );
}
