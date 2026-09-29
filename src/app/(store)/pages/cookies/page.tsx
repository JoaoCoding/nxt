import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, LegalSection } from "@/components/legal/legal-page";
import { buildMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildMetadata({
  title: "Politique de cookies",
  description: "Les cookies utilisés par le site NXT : uniquement des cookies strictement nécessaires.",
  path: "/pages/cookies",
});

const cookies = [
  {
    name: "nxt_cart_token",
    purpose: "Retrouver votre panier quand vous n'êtes pas connecté. Contient un identifiant aléatoire, jamais de donnée personnelle.",
    duration: "60 jours",
  },
  {
    name: "nxt_discount_code",
    purpose: "Mémoriser le code promotionnel que vous avez appliqué à votre panier.",
    duration: "7 jours",
  },
  {
    name: "sb-…-auth-token",
    purpose: "Garder votre session ouverte quand vous êtes connecté à votre compte (fournisseur d'authentification Supabase).",
    duration: "Jusqu'à votre déconnexion (400 jours au maximum)",
  },
];

export default function CookiesPage() {
  return (
    <LegalPage
      title="Politique de cookies"
      intro="Un cookie est un petit fichier enregistré sur votre appareil par le site que vous visitez."
      path="/pages/cookies"
    >
      <LegalSection title="Ce que nous utilisons">
        <p>
          Le site n&apos;utilise <strong>que des cookies strictement nécessaires</strong> à son fonctionnement : sans eux, le panier et la
          connexion ne fonctionneraient pas. Ils sont exemptés de consentement (article 82 de la loi Informatique et Libertés) : aucun bandeau
          n&apos;est donc affiché.
        </p>
        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[34rem] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-ink text-xs uppercase tracking-wider text-ink">
                <th className="py-2 pr-4 font-semibold">Cookie</th>
                <th className="py-2 pr-4 font-semibold">Rôle</th>
                <th className="py-2 font-semibold">Durée</th>
              </tr>
            </thead>
            <tbody>
              {cookies.map((c) => (
                <tr key={c.name} className="border-b border-line align-top">
                  <td className="py-3 pr-4 font-mono text-xs text-ink">{c.name}</td>
                  <td className="py-3 pr-4">{c.purpose}</td>
                  <td className="py-3">{c.duration}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </LegalSection>

      <LegalSection title="Stockage local du navigateur">
        <p>
          Le popup d&apos;inscription à la newsletter mémorise, dans le stockage local de votre navigateur (et non un cookie), que vous
          l&apos;avez déjà vu ou que vous êtes inscrit, pour ne pas vous le présenter à nouveau. Cette information reste sur votre appareil,
          n&apos;est jamais transmise à NXT et ne sert à aucun suivi.
        </p>
      </LegalSection>

      <LegalSection title="Ce que nous n'utilisons pas">
        <p>
          Le site n&apos;utilise aucun cookie de mesure d&apos;audience, de publicité ou de suivi entre sites. Si nous en ajoutons un jour, nous
          vous demanderons votre accord avant de les déposer et mettrons cette page à jour.
        </p>
      </LegalSection>

      <LegalSection title="Paiement">
        <p>
          Lorsque vous êtes redirigé vers la page de paiement de Stripe, celle-ci peut déposer ses propres cookies, nécessaires à la sécurité du
          paiement et à la prévention de la fraude. Ils sont régis par la politique de Stripe et non par la nôtre.
        </p>
      </LegalSection>

      <LegalSection title="Gérer les cookies">
        <p>
          Vous pouvez supprimer ou bloquer les cookies depuis les réglages de votre navigateur. Attention : bloquer les cookies nécessaires
          empêche d&apos;utiliser le panier et de vous connecter.
        </p>
        <p>
          Pour en savoir plus sur vos données, consultez la <Link href="/pages/confidentialite">politique de confidentialité</Link>.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
