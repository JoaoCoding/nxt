import type { Metadata, Viewport } from "next";
import Image from "next/image";
import Link from "next/link";
import { Countdown } from "@/components/store/countdown";
import { PrelaunchSignup } from "@/components/prelaunch/prelaunch-signup";
import { Reveal } from "@/components/prelaunch/reveal";
import { PRELAUNCH_PUBLIC_COUNT_MIN } from "@/lib/prelaunch";
import { getPrelaunchConfig, upcomingOpening } from "@/modules/prelaunch/settings";
import { NEWSLETTER_DISCOUNT_PERCENT, SITE_NAME, SOCIAL_LINKS } from "@/lib/constants";
import { countPrelaunchSignups } from "@/modules/prelaunch/service";
import heroImage from "../../../../public/prelaunch/tee-rack.jpg";
import streetImage from "../../../../public/prelaunch/street.jpg";
import teeImage from "../../../../public/prelaunch/archive-tee.jpg";
import flatlayImage from "../../../../public/prelaunch/flatlay.jpg";

const PILLARS = [
  { n: "01", title: "Physique", copy: "Des vêtements faits pour bouger, transpirer, et durer. Séance après séance." },
  {
    n: "02",
    title: "Discipline",
    copy: "Une esthétique minimaliste, sans superflu. Pour ceux qui avancent chaque jour, même quand personne ne regarde.",
  },
  { n: "03", title: "Communauté", copy: "Une marque construite avec ceux qui progressent ensemble. Toi compris, dès maintenant." },
];

const ARCHIVE_WORDS = [
  { word: "Form", copy: "Une silhouette pensée pour la salle comme pour la rue." },
  { word: "Function", copy: "Rien d'inutile. Chaque détail a une raison d'être là." },
  { word: "Performance", copy: "Pour ceux qui n'attendent pas le bon moment pour commencer." },
];

const PERKS = [
  { n: "01", title: "Tu entres avant tout le monde", copy: "L'accès au drop s'ouvre d'abord pour les inscrits." },
  {
    n: "02",
    title: `−${NEWSLETTER_DISCOUNT_PERCENT} % sur ta première commande`,
    copy: "Ton code personnel arrive par email dès l'inscription.",
  },
  { n: "03", title: "Les infos en premier", copy: "La date, l'heure, les pièces : tu les apprends avant les autres." },
];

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

// Barre du navigateur mobile en noir, comme la page.
export const viewport: Viewport = { themeColor: "#000000" };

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
    <div className="prelaunch-root bg-ink text-paper">
      <section className="relative isolate flex min-h-svh flex-col overflow-hidden">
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

        <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col justify-end px-5 pb-10 pt-24 md:justify-center md:px-12 md:pb-16">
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

            <div id="inscription" className="animate-fade-up mt-8 scroll-mt-10 [animation-delay:280ms]">
              <PrelaunchSignup />
            </div>
          </div>
        </div>

        <a
          href="#manifeste"
          className="mx-auto mb-6 hidden flex-col items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-paper/45 transition hover:text-paper md:flex"
        >
          L&apos;histoire
          <span className="h-8 w-px bg-gradient-to-b from-paper/60 to-transparent" />
        </a>
      </section>

      <main>
        {/* ---------- Manifeste ---------- */}
        <section id="manifeste" className="mx-auto max-w-7xl scroll-mt-0 px-5 py-24 md:px-12 md:py-36">
          <Reveal>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">Le manifeste</p>
            <h2 className="mt-5 text-5xl font-black uppercase leading-[0.9] tracking-tight sm:text-7xl md:text-8xl">
              More than
              <br />
              sport.
            </h2>
          </Reveal>
          <div className="mt-12 grid gap-8 md:mt-16 md:grid-cols-2 md:gap-16">
            <Reveal delay={0.1}>
              <p className="text-xl font-medium leading-snug text-paper md:text-2xl">
                NXT part d&apos;une idée simple&nbsp;: avancer. Pas d&apos;un coup, pas pour la photo. Un peu plus, chaque jour.
              </p>
            </Reveal>
            <Reveal delay={0.2}>
              <div className="space-y-5 text-base leading-relaxed text-paper/65 md:text-lg">
                <p>
                  La séance qu&apos;on ne saute pas. La rue juste après. Le réveil qui sonne trop tôt, et qu&apos;on écoute quand même. On
                  voulait des vêtements qui suivent tout ça, sans logo criard, sans superflu.
                </p>
                <p>
                  Noir, blanc, et juste ce qu&apos;il faut de caractère. Pour ceux qui progressent&nbsp;: physiquement, mentalement, au
                  quotidien.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ---------- Piliers + photo de rue ---------- */}
        <section className="mx-auto grid max-w-7xl gap-12 px-5 pb-24 md:grid-cols-[1fr_1.1fr] md:items-center md:gap-20 md:px-12 md:pb-36">
          <Reveal className="relative aspect-[705/1000] overflow-hidden rounded-3xl md:aspect-[705/1100]">
            <Image
              src={streetImage}
              alt="Le t-shirt NXT Archive 001 porté dans la rue, vu de dos"
              fill
              placeholder="blur"
              sizes="(min-width: 768px) 45vw, 100vw"
              className="object-cover object-top grayscale-[35%]"
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/80 to-transparent p-5 pt-16">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-paper/80">Salle · Rue · Quotidien</p>
            </div>
          </Reveal>
          <div>
            <Reveal>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-paper/50">Ce qui nous guide</p>
              <h2 className="mt-4 text-3xl font-extrabold tracking-tight md:text-5xl">Trois idées. Pas une de plus.</h2>
            </Reveal>
            <ol className="mt-10 divide-y divide-paper/10! border-y border-paper/10!">
              {PILLARS.map((p, i) => (
                <li key={p.n}>
                  <Reveal delay={0.08 * i} className="grid grid-cols-[3rem_1fr] gap-4 py-7">
                    <span className="pt-1 text-sm font-semibold tabular-nums text-accent">{p.n}</span>
                    <div>
                      <h3 className="text-xl font-bold uppercase tracking-tight md:text-2xl">{p.title}</h3>
                      <p className="mt-2 text-sm leading-relaxed text-paper/60 md:text-base">{p.copy}</p>
                    </div>
                  </Reveal>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ---------- Bandeau ---------- */}
        <div className="overflow-hidden border-y border-paper/10! py-6 md:py-8" aria-hidden>
          <div className="flex w-max animate-marquee whitespace-nowrap">
            {Array.from({ length: 2 }).map((_, k) => (
              <div key={k} className="flex shrink-0 items-center">
                {["No limits", "Just NXT", "More than sport", "Archive 001"].map((t) => (
                  <span key={t} className="flex items-center text-4xl font-black uppercase tracking-tight md:text-6xl">
                    <span className="px-6 md:px-10">{t}</span>
                    <span className="h-2.5 w-2.5 rounded-full bg-accent" />
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* ---------- Archive 001 ---------- */}
        <section className="mx-auto max-w-7xl px-5 py-24 md:px-12 md:py-36">
          <div className="grid gap-12 md:grid-cols-2 md:items-center md:gap-20">
            <Reveal className="order-2 md:order-1">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">La première pièce</p>
              <h2 className="mt-4 text-5xl font-black uppercase leading-[0.9] tracking-tight md:text-7xl">
                Archive
                <br />
                001
              </h2>
              <p className="mt-6 max-w-md text-base leading-relaxed text-paper/65 md:text-lg">
                C&apos;est là que tout commence. Au dos&nbsp;: un buste en trait, la flèche NXT, des repères comme sur un plan. Et trois
                mots qui résument tout.
              </p>
              <dl className="mt-10 space-y-6">
                {ARCHIVE_WORDS.map((w) => (
                  <div key={w.word} className="border-l-2 border-accent! pl-5">
                    <dt className="text-lg font-extrabold uppercase tracking-[0.08em]">{w.word}</dt>
                    <dd className="mt-1 text-sm text-paper/60 md:text-base">{w.copy}</dd>
                  </div>
                ))}
              </dl>
            </Reveal>
            <Reveal delay={0.15} className="order-1 md:order-2">
              <div className="relative">
                <div className="absolute inset-[12%] rounded-full bg-paper/[0.06] blur-3xl" aria-hidden />
                <Image
                  src={teeImage}
                  alt="Le dos du t-shirt NXT Archive 001 : wordmark, flèche et buste en trait"
                  placeholder="blur"
                  sizes="(min-width: 768px) 45vw, 100vw"
                  className="relative h-auto w-full"
                />
              </div>
            </Reveal>
          </div>
        </section>

        {/* ---------- Pourquoi s'inscrire ---------- */}
        <section className="relative isolate overflow-hidden">
          <Image src={flatlayImage} alt="" fill placeholder="blur" sizes="100vw" className="-z-20 object-cover opacity-35 grayscale" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-b from-ink via-ink/60 to-ink" />
          <div className="mx-auto max-w-7xl px-5 py-24 md:px-12 md:py-36">
            <Reveal>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-paper/50">Être sur la liste</p>
              <h2 className="mt-4 max-w-2xl text-3xl font-extrabold tracking-tight md:text-5xl">Ce que ça change pour toi.</h2>
            </Reveal>
            <div className="mt-12 grid gap-4 md:grid-cols-3">
              {PERKS.map((p, i) => (
                <Reveal key={p.n} delay={0.08 * i}>
                  <div className="h-full rounded-3xl border border-paper/12! bg-ink/60 p-6 backdrop-blur-md md:p-8">
                    <span className="text-sm font-semibold tabular-nums text-accent">{p.n}</span>
                    <h3 className="mt-6 text-xl font-bold tracking-tight">{p.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-paper/60">{p.copy}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* ---------- Appel final ---------- */}
        <section className="mx-auto max-w-7xl px-5 py-24 text-center md:px-12 md:py-36">
          <Reveal>
            <h2 className="text-5xl font-black uppercase leading-[1.02] tracking-tight sm:text-6xl md:text-8xl">
              Sois là
              <br />
              au début.
            </h2>
            <p className="mx-auto mt-6 max-w-md text-base text-paper/65 md:text-lg">
              Le premier drop ne se refait pas. Inscris-toi, on te prévient avant tout le monde.
            </p>
            <a
              href="#inscription"
              className="nxt-focus mt-10 inline-flex h-13 items-center gap-2 rounded-full bg-paper px-8 text-xs font-bold uppercase tracking-[0.12em] text-ink transition hover:bg-mist"
            >
              Je veux un accès
            </a>
          </Reveal>
        </section>
      </main>

      <footer className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-paper/10! px-5 py-5 text-[11px] text-paper/45 md:px-12">
        <p>
          © {year} {SITE_NAME}
        </p>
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
