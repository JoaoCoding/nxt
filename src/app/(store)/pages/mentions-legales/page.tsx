import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, LegalSection, Val } from "@/components/legal/legal-page";
import { HOSTS, LEGAL } from "@/lib/legal";
import { SITE_URL } from "@/lib/constants";
import { buildMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildMetadata({
  title: "Mentions légales",
  description: "Éditeur, hébergeur et informations légales du site NXT.",
  path: "/pages/mentions-legales",
});

export default function MentionsLegalesPage() {
  return (
    <LegalPage
      title="Mentions légales"
      intro="Informations légales du site, conformément à l'article 6 de la loi n° 2004-575 du 21 juin 2004 pour la confiance dans l'économie numérique (LCEN)."
      path="/pages/mentions-legales"
    >
      <LegalSection title="Éditeur du site">
        <p>
          Le site <strong>{SITE_URL.replace(/^https?:\/\//, "")}</strong> est édité par{" "}
          <strong>{LEGAL.ownerName}</strong>, {LEGAL.legalForm}, exerçant sous le nom commercial{" "}
          <strong>{LEGAL.tradeName}</strong>.
        </p>
        <ul>
          <li>
            Adresse : {LEGAL.address.line1}, <Val value={LEGAL.address.postalCode && LEGAL.address.city ? `${LEGAL.address.postalCode} ${LEGAL.address.city}` : null} label="code postal et ville" />
          </li>
          <li>SIRET : {LEGAL.siret}</li>
          <li>
            Email : <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a>
          </li>
          <li>
            Téléphone : <Val value={LEGAL.phone} label="numéro de téléphone" />
          </li>
          <li>
            TVA :{" "}
            {LEGAL.vat === "franchise" ? (
              "TVA non applicable, art. 293 B du CGI."
            ) : LEGAL.vat === "assujetti" ? (
              <Val value={LEGAL.vatNumber} label="numéro de TVA intracommunautaire" />
            ) : (
              <Val value={null} label="régime de TVA" />
            )}
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="Directeur de la publication">
        <p>{LEGAL.ownerName}, en qualité d&apos;éditeur du site.</p>
      </LegalSection>

      <LegalSection title="Hébergement">
        <p>Le site est hébergé par :</p>
        <ul>
          <li>
            <strong>{HOSTS.site.name}</strong> — {HOSTS.site.address} (
            <a href={HOSTS.site.website} target="_blank" rel="noreferrer">
              vercel.com
            </a>
            ).
          </li>
          <li>
            Les données (comptes, commandes) sont stockées chez <strong>{HOSTS.database.name}</strong> (
            <a href={HOSTS.database.website} target="_blank" rel="noreferrer">
              supabase.com
            </a>
            ).
          </li>
        </ul>
        <p>
          Les paiements sont traités par Stripe, et les emails de service envoyés via Resend. Le détail figure dans notre{" "}
          <Link href="/pages/confidentialite">politique de confidentialité</Link>.
        </p>
      </LegalSection>

      <LegalSection title="Propriété intellectuelle">
        <p>
          L&apos;ensemble des contenus du site (nom et logo NXT, textes, photographies, visuels, mise en page, éléments graphiques) est protégé
          par le droit de la propriété intellectuelle et appartient à l&apos;éditeur ou fait l&apos;objet d&apos;une autorisation d&apos;usage.
          Toute reproduction, représentation, modification ou exploitation, totale ou partielle, sans autorisation écrite préalable est interdite.
        </p>
      </LegalSection>

      <LegalSection title="Responsabilité">
        <p>
          L&apos;éditeur s&apos;efforce de fournir des informations exactes et à jour, mais ne peut garantir l&apos;absence totale d&apos;erreur ou
          d&apos;omission. Le site peut contenir des liens vers des sites tiers (réseaux sociaux notamment) dont l&apos;éditeur n&apos;est pas
          responsable du contenu.
        </p>
        <p>
          Les informations relatives aux compléments alimentaires sont données à titre informatif et ne remplacent pas l&apos;avis d&apos;un
          professionnel de santé.
        </p>
      </LegalSection>

      <LegalSection title="Données personnelles et cookies">
        <p>
          Le traitement de vos données est décrit dans la <Link href="/pages/confidentialite">politique de confidentialité</Link> et l&apos;usage des
          cookies dans la <Link href="/pages/cookies">politique de cookies</Link>.
        </p>
      </LegalSection>

      <LegalSection title="Médiation de la consommation">
        <p>
          Conformément aux articles L611-1 et suivants du Code de la consommation, tout consommateur a le droit de recourir gratuitement à un
          médiateur de la consommation en vue de la résolution amiable d&apos;un litige qui l&apos;oppose à un professionnel, après avoir
          d&apos;abord tenté de le résoudre directement auprès de nous.
        </p>
        <p>
          Médiateur : <Val value={LEGAL.mediator.name} label="nom du médiateur" />
          {LEGAL.mediator.website && (
            <>
              {" — "}
              <a href={LEGAL.mediator.website} target="_blank" rel="noreferrer">
                {LEGAL.mediator.website}
              </a>
            </>
          )}
          {LEGAL.mediator.address && <> — {LEGAL.mediator.address}</>}
        </p>
      </LegalSection>

      <LegalSection title="Droit applicable">
        <p>Le site et les présentes mentions sont soumis au droit français.</p>
      </LegalSection>
    </LegalPage>
  );
}
