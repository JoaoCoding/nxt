import Link from "next/link";
import { BreadcrumbJsonLd } from "@/lib/seo/json-ld";
import { LEGAL_UPDATED } from "@/lib/legal";

/** Repère affiché à la place d'une information légale pas encore renseignée. */
export function Todo({ children }: { children: React.ReactNode }) {
  return (
    <mark className="rounded-sm border border-dashed border-ink bg-mist px-1.5 py-0.5 text-[0.85em] font-semibold text-ink">
      À compléter : {children}
    </mark>
  );
}

/** Affiche la valeur si elle existe, sinon le repère « À compléter ». */
export function Val({ value, label }: { value: string | null | undefined; label: string }) {
  return value ? <>{value}</> : <Todo>{label}</Todo>;
}

export function LegalSection({ id, title, children }: { id?: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="mt-12 scroll-mt-24 first:mt-0">
      <h2 className="nxt-display text-xl md:text-2xl">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function LegalPage({
  title,
  intro,
  path,
  showUpdated = true,
  children,
}: {
  title: string;
  intro?: string;
  path: string;
  showUpdated?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div>
      <BreadcrumbJsonLd items={[{ name: "Accueil", path: "/" }, { name: title, path }]} />

      <section className="bg-ink py-16 text-paper md:py-24">
        <div className="nxt-container">
          <p className="mb-4 text-xs font-semibold uppercase tracking-[0.3em] text-paper/70">Informations</p>
          <h1 className="max-w-3xl nxt-display text-4xl md:text-5xl">{title}</h1>
          {intro && <p className="mt-4 max-w-2xl text-base text-paper/70">{intro}</p>}
          {showUpdated && <p className="mt-6 text-xs text-paper/50">Dernière mise à jour : {LEGAL_UPDATED}</p>}
        </div>
      </section>

      <div className="nxt-container py-12 md:py-20">
        <div className="max-w-3xl text-[15px] text-ink/80 [&_a]:font-medium [&_a]:text-ink [&_a]:underline [&_a]:underline-offset-2 [&_li]:mt-1.5 [&_p]:mt-3 [&_p:first-child]:mt-0 [&_strong]:font-semibold [&_strong]:text-ink [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-5 [&_p]:leading-relaxed">
          {children}
        </div>
        <p className="mt-16 text-xs text-muted">
          Une question sur ces informations ? <Link href="/pages/contact">Contactez-nous</Link>.
        </p>
      </div>
    </div>
  );
}
