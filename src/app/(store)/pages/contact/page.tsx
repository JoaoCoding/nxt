import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, LegalSection, Val } from "@/components/legal/legal-page";
import { LEGAL } from "@/lib/legal";
import { buildMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildMetadata({
  title: "Contact",
  description: "Contacter NXT pour une question sur une commande, un retour ou un produit.",
  path: "/pages/contact",
});

export default function ContactPage() {
  return (
    <LegalPage
      title="Contact"
      intro="Une question sur une commande, un retour ou un produit ? Écrivez-nous."
      path="/pages/contact"
      showUpdated={false}
    >
      <LegalSection title="Nous écrire">
        <ul>
          <li>
            Email : <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a>
          </li>
          <li>
            Téléphone : <Val value={LEGAL.phone} label="numéro de téléphone" />
          </li>
          <li>
            Courrier : {LEGAL.ownerName} (NXT), {LEGAL.address.line1},{" "}
            <Val value={LEGAL.address.postalCode && LEGAL.address.city ? `${LEGAL.address.postalCode} ${LEGAL.address.city}` : null} label="code postal et ville" />
          </li>
        </ul>
        <p>
          Pour aller plus vite, indiquez votre <strong>numéro de commande</strong> (de la forme NXT-…) dans votre message.
        </p>
      </LegalSection>

      <LegalSection title="Avant de nous écrire">
        <ul>
          <li>
            Suivi et délais : <Link href="/pages/livraison">Livraison</Link>
          </li>
          <li>
            Renvoyer un article : <Link href="/pages/retours">Retours &amp; rétractation</Link>
          </li>
          <li>
            Vos commandes : <Link href="/account/orders">Mon compte</Link>
          </li>
        </ul>
      </LegalSection>
    </LegalPage>
  );
}
