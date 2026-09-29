import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, LegalSection } from "@/components/legal/legal-page";
import { ShippingTerms } from "@/components/legal/shipping-terms";
import { buildMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildMetadata({
  title: "Livraison",
  description: "Zones, délais, tarifs et suivi de livraison des commandes NXT.",
  path: "/pages/livraison",
});

export default function LivraisonPage() {
  return (
    <LegalPage
      title="Livraison"
      intro="Où, quand et à quel prix nous livrons vos commandes."
      path="/pages/livraison"
      showUpdated={false}
    >
      <LegalSection title="Zones, délais et tarifs">
        <ShippingTerms />
      </LegalSection>

      <LegalSection title="Suivi de commande">
        <p>
          Dès l&apos;expédition, vous recevez un email avec le transporteur et le numéro de suivi. Vous retrouvez aussi vos commandes dans{" "}
          <Link href="/account/orders">votre compte</Link>.
        </p>
      </LegalSection>

      <LegalSection title="Réception du colis">
        <p>
          Vérifiez l&apos;état du colis à la livraison. En cas de colis ouvert, abîmé ou incomplet, formulez des réserves auprès du transporteur
          (ou refusez le colis) et prévenez-nous rapidement à <Link href="/pages/contact">notre adresse de contact</Link>.
        </p>
        <p>
          Si personne n&apos;est présent à la livraison, le transporteur dépose un avis de passage ou le colis en point relais : pensez à le
          retirer dans le délai indiqué.
        </p>
      </LegalSection>

      <LegalSection title="Retard ou colis non reçu">
        <p>
          Sauf date de livraison précisée sur la fiche produit (précommande par exemple), nous livrons au plus tard 30 jours après la commande.
          Passé ce délai, ou si le colis semble perdu, contactez-nous : nous cherchons une solution avec le transporteur (nouvel envoi ou
          remboursement). Vos droits en cas de retard sont détaillés dans nos <Link href="/pages/cgv">conditions générales de vente</Link>.
        </p>
      </LegalSection>

      <LegalSection title="Une question ?">
        <p>
          Les conditions détaillées figurent dans nos <Link href="/pages/cgv">conditions générales de vente</Link>. Pour retourner un article,
          consultez <Link href="/pages/retours">la page Retours</Link>.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
