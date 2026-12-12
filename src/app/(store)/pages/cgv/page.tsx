import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, LegalSection, Todo, Val } from "@/components/legal/legal-page";
import { ShippingTerms } from "@/components/legal/shipping-terms";
import { LOYALTY_TIERS, LOYALTY_XP_PER_EURO, NUTRITION_FORCED_OFF } from "@/lib/constants";
import { LEGAL, RETURN_WINDOW_DAYS, WITHDRAWAL_DAYS } from "@/lib/legal";
import { formatMoney } from "@/lib/money";
import { buildMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildMetadata({
  title: "Conditions générales de vente",
  description: "Conditions générales de vente de la boutique NXT : commande, prix, paiement, livraison, retours et garanties.",
  path: "/pages/cgv",
});

export default function CgvPage() {
  return (
    <LegalPage
      title="Conditions générales de vente"
      intro="Elles s'appliquent à toute commande passée sur le site NXT par un consommateur. Elles sont consultables à tout moment et acceptées avant chaque paiement."
      path="/pages/cgv"
    >
      <LegalSection title="1. Vendeur">
        <p>
          Les produits sont vendus par <strong>{LEGAL.ownerName}</strong>, {LEGAL.legalForm}, nom commercial <strong>{LEGAL.tradeName}</strong>,
          SIRET {LEGAL.siret}, {LEGAL.address.line1},{" "}
          <Val value={LEGAL.address.postalCode && LEGAL.address.city ? `${LEGAL.address.postalCode} ${LEGAL.address.city}` : null} label="code postal et ville" />
          . Email : <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a>. Téléphone : <Val value={LEGAL.phone} label="numéro de téléphone" />.
        </p>
        <p>
          Voir aussi les <Link href="/pages/mentions-legales">mentions légales</Link>.
        </p>
      </LegalSection>

      <LegalSection title="2. Champ d'application">
        <p>
          Les présentes conditions régissent les ventes de vêtements{NUTRITION_FORCED_OFF ? "" : " et de produits de nutrition sportive"} conclues à distance sur ce site, entre
          NXT et un client agissant en qualité de consommateur. La commande implique l&apos;acceptation sans réserve de ces conditions, dans la
          version en vigueur au moment de la commande. Le contrat est conclu en français.
        </p>
      </LegalSection>

      <LegalSection title="3. Produits">
        <p>
          Les caractéristiques essentielles des produits (description, matières, composition, tailles, contenance) figurent sur chaque fiche
          produit. Les photographies illustrent le produit mais peuvent légèrement différer de la réalité, notamment pour les couleurs selon
          l&apos;écran.
        </p>
        <p>
          <strong>Compléments alimentaires</strong> : ils ne se substituent pas à une alimentation variée et équilibrée ni à un mode de vie
          sain. Respectez la dose journalière indiquée sur l&apos;emballage, tenez-les hors de portée des jeunes enfants et demandez l&apos;avis
          d&apos;un professionnel de santé en cas de grossesse, d&apos;allaitement, de traitement médical ou de doute.
        </p>
        <p>Les offres sont valables dans la limite des stocks disponibles.</p>
      </LegalSection>

      <LegalSection title="4. Prix">
        <p>
          {LEGAL.vat === "franchise" ? (
            <>Les prix sont indiqués en euros. TVA non applicable, art. 293 B du CGI.</>
          ) : LEGAL.vat === "assujetti" ? (
            <>Les prix sont indiqués en euros, toutes taxes comprises (TTC).</>
          ) : (
            <>
              Les prix sont indiqués en euros. <Todo>régime de TVA (TTC ou « TVA non applicable, art. 293 B du CGI »)</Todo>
            </>
          )}{" "}
          Les frais de livraison sont indiqués séparément et ajoutés avant le paiement. Le prix à payer est celui affiché au récapitulatif de
          commande.
        </p>
        <p>
          NXT peut modifier ses prix à tout moment, mais les produits sont facturés au prix en vigueur au moment de la validation de la commande.
          Un seul code promotionnel peut être utilisé par commande, dans le respect de ses conditions (période, montant minimum, limite
          d&apos;utilisation).
        </p>
      </LegalSection>

      <LegalSection title="5. Commande">
        <p>Pour commander, vous choisissez vos produits, les ajoutez au panier, renseignez vos coordonnées et votre adresse de livraison,
          choisissez le mode de livraison, puis vérifiez le récapitulatif. Vous pouvez corriger les erreurs avant de valider.</p>
        <p>
          Vous cochez la case d&apos;acceptation des présentes conditions, puis renseignez votre moyen de paiement et cliquez sur le bouton
          « Commande avec obligation de paiement ». La commande est ferme dès l&apos;acceptation du paiement, et vous recevez un email de
          confirmation.
        </p>
        <p>
          Si un produit devient indisponible malgré la commande, NXT vous en informe sans délai et vous rembourse les sommes versées pour ce
          produit. NXT peut refuser ou annuler une commande pour un motif légitime (litige de paiement antérieur, suspicion de fraude, erreur
          manifeste de prix), en vous remboursant intégralement.
        </p>
      </LegalSection>

      <LegalSection title="6. Précommandes">
        <p>
          Certains produits peuvent être proposés en précommande. La fiche produit le précise, avec la date de disponibilité estimée. Le
          paiement est demandé à la commande et le produit est expédié dès qu&apos;il est disponible, à la date annoncée ou, à défaut, dans le
          délai prévu à l&apos;article 8. Si une précommande est annulée ou ne peut pas être honorée, vous en êtes informé par email et
          intégralement remboursé.
        </p>
      </LegalSection>

      <LegalSection title="7. Paiement">
        <p>
          Le paiement s&apos;effectue en ligne, en euros, sur la page sécurisée de notre prestataire <strong>Stripe</strong>, par carte bancaire
          ou par les autres moyens proposés à ce moment-là. NXT n&apos;a jamais accès à vos numéros de carte. Le paiement est exigible
          immédiatement, à la commande.
        </p>
        <p>
          Les produits restent la propriété de NXT jusqu&apos;au paiement complet du prix. Une commande dont le paiement échoue ou n&apos;est
          pas finalisé n&apos;est pas validée.
        </p>
      </LegalSection>

      <LegalSection id="livraison" title="8. Livraison">
        <ShippingTerms />
        <p>
          Sauf indication contraire sur la fiche produit, la commande est livrée au plus tard <strong>30 jours</strong> après sa conclusion. Les
          risques de perte ou d&apos;endommagement sont transférés au client lors de la livraison, c&apos;est-à-dire à la prise de possession
          physique du colis.
        </p>
        <p>
          En cas de retard, vous pouvez enjoindre NXT, par courrier ou email, de livrer dans un délai supplémentaire raisonnable. Si la livraison
          n&apos;a pas lieu dans ce délai, vous pouvez résoudre le contrat et obtenir le remboursement de toutes les sommes versées dans les{" "}
          {WITHDRAWAL_DAYS} jours (articles L216-2 et L216-3 du Code de la consommation). Le contrat peut être résolu immédiatement si NXT a
          refusé de livrer ou si la date de livraison était une condition essentielle de votre achat.
        </p>
        <p>
          Vérifiez le colis à la réception. En cas d&apos;avarie ou de colis manquant, émettez des réserves auprès du transporteur et informez
          NXT rapidement.
        </p>
      </LegalSection>

      <LegalSection id="retractation" title="9. Retours et droit de rétractation">
        <p>
          Vous disposez de <strong>{RETURN_WINDOW_DAYS} jours</strong> à compter de la réception pour retourner un article sans avoir à vous
          justifier, ce qui inclut le droit légal de rétractation de {WITHDRAWAL_DAYS} jours (articles L221-18 et suivants du Code de la
          consommation). <strong>Les frais de retour sont à votre charge.</strong>
        </p>
        <p>
          Les articles doivent être retournés neufs, non portés, dans leur emballage d&apos;origine{NUTRITION_FORCED_OFF ? "" : " ; les produits de nutrition doivent être non ouverts"}. Conformément à l&apos;article L221-28, le droit de rétractation ne s&apos;applique pas aux produits descellés qui ne peuvent
          être renvoyés pour des raisons d&apos;hygiène ou de protection de la santé, ni aux produits susceptibles de se détériorer ou de se
          périmer rapidement.
        </p>
        <p>
          Le remboursement intervient au plus tard {WITHDRAWAL_DAYS} jours après la réception de votre demande de rétractation, par le même moyen
          de paiement, et peut être différé jusqu&apos;à réception des articles ou preuve de leur expédition. La procédure détaillée, les
          conditions de remboursement des frais de livraison et le formulaire type de rétractation figurent sur la page{" "}
          <Link href="/pages/retours">Retours &amp; rétractation</Link>.
        </p>
      </LegalSection>

      <LegalSection id="garanties" title="10. Garanties légales">
        <p>
          NXT reste tenu des défauts de conformité du bien au contrat et des vices cachés, dans les conditions suivantes.
        </p>
        <p>
          <strong>Garantie légale de conformité</strong> (articles L217-3 et suivants du Code de la consommation) : vous bénéficiez d&apos;un délai
          de 2 ans à compter de la délivrance du bien pour agir. Pendant ce délai, vous n&apos;avez pas à prouver que le défaut existait au moment
          de la délivrance. En cas de défaut de conformité, vous pouvez choisir entre la réparation et le remplacement du bien, sous réserve de
          coûts manifestement disproportionnés. Si la réparation ou le remplacement est impossible, ou n&apos;intervient pas dans un délai
          raisonnable, vous pouvez obtenir une réduction du prix ou la résolution du contrat. Les frais de retour au titre de cette garantie sont
          à la charge de NXT.
        </p>
        <p>
          <strong>Garantie des vices cachés</strong> (articles 1641 et suivants du Code civil) : le vendeur répond des défauts cachés de la chose
          vendue qui la rendent impropre à l&apos;usage auquel on la destine ou en diminuent tellement l&apos;usage que l&apos;acheteur ne
          l&apos;aurait pas acquise, ou l&apos;aurait acquise à un moindre prix. L&apos;action doit être exercée dans un délai de 2 ans à compter
          de la découverte du vice. L&apos;acheteur choisit entre la résolution de la vente et une réduction du prix.
        </p>
        <p>Pour faire jouer ces garanties, contactez-nous avec votre numéro de commande et, si possible, des photographies du défaut.</p>
      </LegalSection>

      <LegalSection title="11. Responsabilité">
        <p>
          NXT est responsable dans les conditions prévues par la loi. Sa responsabilité ne peut être engagée en cas de mauvaise utilisation du
          produit, de non-respect des recommandations d&apos;usage (notamment pour les compléments alimentaires) ou de force majeure.
        </p>
      </LegalSection>

      <LegalSection title="12. Propriété intellectuelle">
        <p>
          Les marques, logos, visuels et contenus du site sont la propriété de NXT ou de ses partenaires. L&apos;achat d&apos;un produit
          n&apos;emporte aucun droit de reproduction ou d&apos;usage commercial sur ces éléments.
        </p>
      </LegalSection>

      <LegalSection title="13. Données personnelles">
        <p>
          NXT traite vos données pour gérer votre commande et votre compte, dans le respect du RGPD. Le détail (finalités, durées, droits) figure
          dans la <Link href="/pages/confidentialite">politique de confidentialité</Link>.
        </p>
      </LegalSection>

      <LegalSection title="14. Réclamations et médiation">
        <p>
          Pour toute réclamation, écrivez d&apos;abord à <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a>. À défaut de solution amiable, vous
          pouvez recourir gratuitement au médiateur de la consommation : <Val value={LEGAL.mediator.name} label="nom et coordonnées du médiateur" />
          {LEGAL.mediator.website && (
            <>
              {" — "}
              <a href={LEGAL.mediator.website} target="_blank" rel="noreferrer">
                {LEGAL.mediator.website}
              </a>
            </>
          )}
          .
        </p>
      </LegalSection>

      <LegalSection title="15. Droit applicable et litiges">
        <p>
          Les présentes conditions sont soumises au droit français. En cas de litige, et à défaut de résolution amiable, les tribunaux français
          sont compétents ; vous pouvez saisir la juridiction du lieu où vous demeurez, conformément aux règles de compétence applicables aux
          consommateurs.
        </p>
      </LegalSection>

      <LegalSection id="fidelite" title="16. Programme de fidélité">
        <p>
          Le programme de fidélité NXT est gratuit et ouvert à tout client titulaire d&apos;un compte. Il permet de cumuler des points
          d&apos;expérience (« XP ») à chaque achat et de bénéficier d&apos;avantages selon le palier atteint. L&apos;inscription au programme
          est automatique à la création du compte et n&apos;oblige à aucun achat.
        </p>
        <p>
          <strong>Gain d&apos;XP.</strong> Chaque euro dépensé rapporte {LOYALTY_XP_PER_EURO} XP. Le montant pris en compte est celui des
          articles, après déduction des remises et hors frais de livraison, arrondi à l&apos;euro supérieur. L&apos;XP est créditée sur le
          compte une fois le paiement confirmé. Les commandes passées sans être connecté à son compte ne rapportent pas d&apos;XP et ne peuvent
          pas être rattachées après coup.
        </p>
        <p>
          <strong>Paliers et avantages.</strong> L&apos;XP est cumulée sans limite de durée et détermine le palier du compte :
        </p>
        <ul>
          {LOYALTY_TIERS.map((tier) => (
            <li key={tier.id}>
              <strong>{tier.name}</strong>
              {tier.minXp > 0 ? ` (à partir de ${tier.minXp} XP)` : " (à l'inscription)"}
              {" : "}
              {[
                tier.giftCardCents > 0 ? `carte cadeau de ${formatMoney(tier.giftCardCents)}` : null,
                tier.freeShippingFromCents === 0
                  ? "livraison offerte sur toutes les commandes"
                  : tier.freeShippingFromCents
                    ? `livraison offerte dès ${formatMoney(tier.freeShippingFromCents)} d'achat`
                    : null,
              ]
                .filter(Boolean)
                .join(" et ") || "aucun avantage spécifique"}
              .
            </li>
          ))}
        </ul>
        <p>
          Un palier atteint n&apos;est jamais perdu, sauf en cas de remboursement (voir ci-dessous). Les avantages de livraison s&apos;appliquent
          automatiquement au panier pour les clients connectés.
        </p>
        <p>
          <strong>Cartes cadeaux.</strong> Chaque palier offre, une seule fois par compte, une carte cadeau sous la forme d&apos;un code de
          réduction affiché dans l&apos;espace client (rubrique Fidélité) et envoyé par email. Ce code est personnel, non cessible, utilisable en
          une seule fois et à valeur fixe : si le montant de la commande est inférieur à celui de la carte, la différence n&apos;est ni
          remboursée ni reportée. Il n&apos;est pas échangeable contre de l&apos;argent, ne peut pas être cumulé avec un autre code
          promotionnel sur la même commande, et s&apos;utilise au paiement. Il peut être refusé si l&apos;adresse email saisie à la commande
          n&apos;est pas celle du compte.
        </p>
        <p>
          <strong>Retours et remboursements.</strong> En cas de remboursement total ou partiel d&apos;une commande (rétractation, retour,
          annulation), l&apos;XP gagnée sur cette commande est retirée au prorata du montant remboursé. Les cartes cadeaux déjà délivrées
          restent acquises, mais NXT peut refuser d&apos;en délivrer de nouvelles lorsque l&apos;XP d&apos;un compte ne justifie plus le
          palier.
        </p>
        <p>
          <strong>Fraude, modification et fin du programme.</strong> NXT peut suspendre un compte, annuler l&apos;XP et les cartes cadeaux
          obtenues en cas d&apos;abus ou de fraude avérés (comptes multiples, commandes fictives, détournement du programme). NXT peut modifier
          les paliers, les barèmes ou les avantages, ou mettre fin au programme, en informant les clients sur le site avec un préavis
          raisonnable ; les cartes cadeaux déjà délivrées restent utilisables. La suppression du compte entraîne la perte de l&apos;XP et des
          cartes cadeaux non utilisées. Les données du programme sont traitées conformément à la{" "}
          <Link href="/pages/confidentialite">politique de confidentialité</Link>.
        </p>
      </LegalSection>

      <LegalSection title="17. Conservation et modification">
        <p>
          NXT conserve les commandes et factures pendant la durée légale. NXT peut modifier les présentes conditions à tout moment : celles
          applicables à une commande sont celles en vigueur le jour où elle est passée.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
