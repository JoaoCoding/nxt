import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, LegalSection, Val } from "@/components/legal/legal-page";
import { LEGAL, RETURN_WINDOW_DAYS, WITHDRAWAL_DAYS } from "@/lib/legal";
import { NUTRITION_FORCED_OFF } from "@/lib/constants";
import { buildMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildMetadata({
  title: "Retours & rétractation",
  description: `Retours sous ${RETURN_WINDOW_DAYS} jours, droit de rétractation et formulaire type.`,
  path: "/pages/retours",
});

export default function RetoursPage() {
  return (
    <LegalPage
      title="Retours & rétractation"
      intro={`Vous avez ${RETURN_WINDOW_DAYS} jours pour changer d'avis. Voici comment faire.`}
      path="/pages/retours"
    >
      <LegalSection title="Le principe">
        <p>
          Vous pouvez retourner un article dans un délai de <strong>{RETURN_WINDOW_DAYS} jours</strong> à compter de sa réception, sans avoir à
          vous justifier. Ce délai inclut et dépasse le délai légal de rétractation de {WITHDRAWAL_DAYS} jours (articles L221-18 et suivants du
          Code de la consommation).
        </p>
        <p>
          <strong>Les frais de retour sont à la charge du client.</strong>
        </p>
      </LegalSection>

      <LegalSection title="Conditions">
        <ul>
          <li>
            <strong>Vêtements</strong> : neufs, non portés, non lavés, avec leurs étiquettes et dans leur emballage d&apos;origine. Vous pouvez
            les essayer comme en boutique, sans plus.
          </li>
          {!NUTRITION_FORCED_OFF && (
            <li>
              <strong>Nutrition et compléments</strong> : produits non ouverts, avec leur scellé intact.
            </li>
          )}
        </ul>
        <p>
          <strong>Exclusions</strong> : conformément à l&apos;article L221-28 du Code de la consommation, le droit de rétractation ne
          s&apos;applique pas aux produits descellés qui ne peuvent être renvoyés pour des raisons d&apos;hygiène ou de protection de la santé{NUTRITION_FORCED_OFF ? ", " : " (produits de nutrition ouverts, par exemple), "}ni aux produits susceptibles de se détériorer ou de se périmer rapidement.
        </p>
        <p>
          Un article retourné abîmé, sali ou incomplet peut faire l&apos;objet d&apos;une réduction du remboursement, à hauteur de la perte de
          valeur due à des manipulations qui vont au-delà de ce qui est nécessaire pour en vérifier la nature et le bon fonctionnement.
        </p>
      </LegalSection>

      <LegalSection title="Comment retourner un article">
        <ol className="mt-3 list-decimal space-y-1.5 pl-5">
          <li>
            Écrivez-nous à <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a> avec votre numéro de commande (de la forme NXT-…) et les articles
            concernés, dans les {RETURN_WINDOW_DAYS} jours suivant la réception. Vous pouvez utiliser le formulaire ci-dessous.
          </li>
          <li>Nous vous confirmons la demande et vous indiquons l&apos;adresse de retour.</li>
          <li>
            Renvoyez le colis, bien protégé, avec un mode d&apos;expédition qui permet un suivi. Conservez la preuve d&apos;expédition : vous
            restez responsable du colis jusqu&apos;à sa réception par nos soins.
          </li>
        </ol>
      </LegalSection>

      <LegalSection title="Remboursement">
        <p>
          Nous vous remboursons au plus tard <strong>{WITHDRAWAL_DAYS} jours</strong> après avoir reçu votre demande de rétractation, mais nous
          pouvons différer le remboursement jusqu&apos;à réception des articles ou jusqu&apos;à ce que vous ayez fourni une preuve
          d&apos;expédition.
        </p>
        <p>
          Le remboursement est effectué avec le même moyen de paiement que celui utilisé pour la commande. Il comprend le prix des articles
          retournés et, en cas de rétractation portant sur toute la commande dans le délai légal de {WITHDRAWAL_DAYS} jours, les frais de
          livraison initiaux au tarif standard. Le supplément éventuel d&apos;une livraison plus rapide que la livraison standard n&apos;est pas
          remboursé.
        </p>
      </LegalSection>

      <LegalSection title="Article défectueux ou non conforme">
        <p>
          Si vous recevez un article défectueux, abîmé ou différent de celui commandé, contactez-nous : les garanties légales décrites dans
          nos <Link href="/pages/cgv#garanties">conditions générales de vente</Link> s&apos;appliquent et les frais de retour sont alors à
          notre charge.
        </p>
      </LegalSection>

      <LegalSection id="formulaire" title="Formulaire type de rétractation">
        <p>
          Vous pouvez recopier ce modèle (annexe de l&apos;article R221-1 du Code de la consommation) et nous l&apos;envoyer par email ou par
          courrier. Son usage n&apos;est pas obligatoire.
        </p>
        <div className="mt-4 border border-line bg-bone p-5 text-sm leading-relaxed">
          <p>
            À l&apos;attention de {LEGAL.ownerName} (NXT), {LEGAL.address.line1},{" "}
            <Val value={LEGAL.address.postalCode && LEGAL.address.city ? `${LEGAL.address.postalCode} ${LEGAL.address.city}` : null} label="code postal et ville" />{" "}
            — {LEGAL.email} :
          </p>
          <p>
            Je/nous (*) vous notifie/notifions (*) par la présente ma/notre (*) rétractation du contrat portant sur la vente du bien (*) ci-dessous :
          </p>
          <ul className="!list-none !pl-0">
            <li>Commandé le (*) / reçu le (*) :</li>
            <li>Numéro de commande :</li>
            <li>Article(s) concerné(s) :</li>
            <li>Nom du (des) consommateur(s) :</li>
            <li>Adresse du (des) consommateur(s) :</li>
            <li>Date :</li>
            <li>Signature du (des) consommateur(s) (uniquement en cas de notification du présent formulaire sur papier) :</li>
          </ul>
          <p className="text-xs text-muted">(*) Rayez la mention inutile.</p>
        </div>
      </LegalSection>
    </LegalPage>
  );
}
