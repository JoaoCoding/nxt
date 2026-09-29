import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, LegalSection, Val } from "@/components/legal/legal-page";
import { INACTIVE_ACCOUNT_YEARS, LEGAL } from "@/lib/legal";
import { buildMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildMetadata({
  title: "Politique de confidentialité",
  description: "Comment NXT collecte, utilise et protège vos données personnelles, et comment exercer vos droits.",
  path: "/pages/confidentialite",
});

const treatments = [
  {
    purpose: "Créer et gérer votre compte",
    data: "Prénom, nom, email, mot de passe (stocké sous forme hachée, jamais en clair), adresses enregistrées",
    basis: "Exécution du contrat (votre demande de création de compte)",
    retention: `Durée de vie du compte ; suppression après ${INACTIVE_ACCOUNT_YEARS} ans d'inactivité`,
  },
  {
    purpose: "Traiter, expédier et suivre vos commandes",
    data: "Nom, email, adresse de livraison et de facturation, téléphone (facultatif), contenu de la commande",
    basis: "Exécution du contrat",
    retention: "Le temps de la commande et du service après-vente, puis archivage des pièces comptables 10 ans",
  },
  {
    purpose: "Encaisser le paiement",
    data: "Statut et montant du paiement (les numéros de carte sont saisis chez Stripe et jamais communiqués à NXT)",
    basis: "Exécution du contrat",
    retention: "10 ans pour les pièces comptables (obligation légale)",
  },
  {
    purpose: "Vous envoyer des emails de service (confirmation, expédition, remboursement, bienvenue)",
    data: "Email, nom, données de la commande",
    basis: "Exécution du contrat",
    retention: "Voir les durées ci-dessus",
  },
  {
    purpose: "Vous prévenir du retour en stock d'un article",
    data: "Email et article concerné",
    basis: "Votre consentement (vous saisissez volontairement votre email)",
    retention: "Jusqu'à l'envoi de l'alerte, puis suppression ; ou dès que vous demandez la suppression",
  },
  {
    purpose: "Vous envoyer la newsletter NXT (actualités, offres, code de bienvenue)",
    data: "Email et date d'inscription",
    basis: "Votre consentement, donné en vous inscrivant depuis le site",
    retention: "Jusqu'à votre désinscription (lien présent dans chaque email), ou 3 ans sans interaction de votre part",
  },
  {
    purpose: "Conserver votre panier",
    data: "Identifiant de panier aléatoire (cookie) et contenu du panier",
    basis: "Intérêt légitime (fournir le service demandé)",
    retention: "60 jours",
  },
  {
    purpose: "Sécuriser le site et prévenir la fraude",
    data: "Données techniques de connexion (adresse IP, journaux d'accès)",
    basis: "Intérêt légitime",
    retention: "Durée limitée, fixée par l'hébergeur",
  },
  {
    purpose: "Respecter nos obligations légales (comptabilité, réponse aux autorités)",
    data: "Données de commande et de facturation",
    basis: "Obligation légale",
    retention: "Durées légales (10 ans pour les pièces comptables)",
  },
];

export default function ConfidentialitePage() {
  return (
    <LegalPage
      title="Politique de confidentialité"
      intro="Ce que nous faisons de vos données, pourquoi, pendant combien de temps, et comment garder la main dessus."
      path="/pages/confidentialite"
    >
      <LegalSection title="Qui est responsable de vos données ?">
        <p>
          Le responsable du traitement est <strong>{LEGAL.ownerName}</strong>, {LEGAL.legalForm}, nom commercial{" "}
          <strong>{LEGAL.tradeName}</strong> (SIRET {LEGAL.siret}), {LEGAL.address.line1},{" "}
          <Val value={LEGAL.address.postalCode && LEGAL.address.city ? `${LEGAL.address.postalCode} ${LEGAL.address.city}` : null} label="code postal et ville" />
          . Contact pour toute question sur vos données : <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a>.
        </p>
      </LegalSection>

      <LegalSection title="Quelles données, pour quoi faire ?">
        <p>
          NXT ne collecte que les données nécessaires. Nous ne vendons pas vos données et ne les utilisons pas pour de la publicité ciblée. Si
          vous vous inscrivez à la newsletter, vous recevez des emails d&apos;actualités et d&apos;offres NXT ; chaque email contient un lien de
          désinscription, gratuit et immédiat.
        </p>
        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[42rem] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-ink text-xs uppercase tracking-wider text-ink">
                <th className="py-2 pr-4 font-semibold">Finalité</th>
                <th className="py-2 pr-4 font-semibold">Données</th>
                <th className="py-2 pr-4 font-semibold">Base légale</th>
                <th className="py-2 font-semibold">Conservation</th>
              </tr>
            </thead>
            <tbody>
              {treatments.map((t) => (
                <tr key={t.purpose} className="border-b border-line align-top">
                  <td className="py-3 pr-4 font-medium text-ink">{t.purpose}</td>
                  <td className="py-3 pr-4">{t.data}</td>
                  <td className="py-3 pr-4">{t.basis}</td>
                  <td className="py-3">{t.retention}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          Certaines données sont nécessaires pour passer commande (email, adresse de livraison) : sans elles, nous ne pouvons pas traiter la
          commande. Le téléphone est facultatif.
        </p>
      </LegalSection>

      <LegalSection title="Qui reçoit vos données ?">
        <p>Seules les personnes qui en ont besoin y ont accès. Nous faisons appel aux prestataires suivants, qui agissent pour notre compte :</p>
        <ul>
          <li>
            <strong>Vercel</strong> : hébergement du site.
          </li>
          <li>
            <strong>Supabase</strong> : base de données et authentification (comptes, commandes).
          </li>
          <li>
            <strong>Stripe</strong> : paiement en ligne sécurisé. Stripe traite les données de paiement sous sa propre responsabilité pour la
            lutte contre la fraude et ses obligations légales.
          </li>
          <li>
            <strong>Resend</strong> : envoi des emails de service.
          </li>
          <li>
            <strong>Transporteurs</strong> : nom, adresse de livraison, et téléphone si vous l&apos;avez renseigné, pour acheminer votre colis.
          </li>
        </ul>
        <p>Nous pouvons aussi communiquer des données aux autorités lorsque la loi l&apos;exige.</p>
      </LegalSection>

      <LegalSection title="Transferts hors de l'Union européenne">
        <p>
          Certains de ces prestataires sont établis hors de l&apos;Union européenne (notamment aux États-Unis) ou peuvent traiter des données
          hors de l&apos;Union. Ces transferts sont encadrés par les garanties prévues par le RGPD : décision d&apos;adéquation (cadre de
          protection des données UE–États-Unis) ou clauses contractuelles types de la Commission européenne, selon le prestataire.
        </p>
      </LegalSection>

      <LegalSection title="Vos droits">
        <p>Vous disposez des droits suivants sur vos données :</p>
        <ul>
          <li>accès à vos données et copie ;</li>
          <li>rectification des données inexactes ;</li>
          <li>effacement, dans les cas prévus par la loi ;</li>
          <li>limitation du traitement et opposition, pour un motif tenant à votre situation ;</li>
          <li>portabilité de vos données ;</li>
          <li>retrait de votre consentement à tout moment, pour les traitements qui reposent dessus ;</li>
          <li>définir des directives sur le sort de vos données après votre décès.</li>
        </ul>
        <p>
          Pour exercer vos droits, écrivez à <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a>. Nous pouvons vous demander de justifier de votre
          identité et nous répondons dans un délai d&apos;un mois. Vous pouvez aussi modifier vos informations directement depuis{" "}
          <Link href="/account">votre compte</Link>.
        </p>
        <p>
          Si vous estimez, après nous avoir contactés, que vos droits ne sont pas respectés, vous pouvez introduire une réclamation auprès de la
          CNIL :{" "}
          <a href="https://www.cnil.fr/fr/plaintes" target="_blank" rel="noreferrer">
            cnil.fr/plaintes
          </a>
          .
        </p>
      </LegalSection>

      <LegalSection title="Sécurité">
        <p>
          Nous prenons des mesures raisonnables pour protéger vos données : connexion chiffrée (HTTPS), mots de passe hachés, accès restreints à la
          base de données, paiement délégué à un prestataire spécialisé. Aucun système n&apos;étant infaillible, nous vous informons ainsi que la
          CNIL en cas de violation de données présentant un risque, conformément à la loi.
        </p>
      </LegalSection>

      <LegalSection title="Cookies">
        <p>
          Le site n&apos;utilise que des cookies strictement nécessaires à son fonctionnement (panier, session de connexion, code promotionnel). Le
          détail figure dans la <Link href="/pages/cookies">politique de cookies</Link>.
        </p>
      </LegalSection>

      <LegalSection title="Mises à jour">
        <p>
          Nous pouvons modifier cette politique, par exemple si nous ajoutons un service. La date de dernière mise à jour figure en haut de la
          page.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
