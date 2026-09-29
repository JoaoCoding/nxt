import { NextResponse, type NextRequest } from "next/server";
import { removeNewsletterSubscriber } from "@/modules/newsletter/service";

/**
 * Lien de désinscription placé dans chaque email newsletter (obligation de
 * l'article L34-5 du Code des postes et des communications électroniques).
 * Sans authentification, comme les inscriptions au restock : le risque
 * (quelqu'un désinscrit l'email d'un tiers d'une liste marketing) est mineur
 * et sans conséquence sur un compte ou une commande.
 */
export async function GET(request: NextRequest) {
  const email = request.nextUrl.searchParams.get("email");
  if (!email) return new NextResponse("Adresse email manquante.", { status: 400 });

  await removeNewsletterSubscriber(email);

  const safeEmail = email.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

  return new NextResponse(
    `<!doctype html><html lang="fr"><meta charset="utf-8"><title>Désinscription — NXT</title>
    <body style="font-family:Helvetica,Arial,sans-serif;max-width:480px;margin:80px auto;text-align:center;color:#111">
      <h1 style="font-size:20px">Désinscription confirmée</h1>
      <p style="color:#6b6b6f">${safeEmail} ne recevra plus d'emails de la newsletter NXT.</p>
      <a href="/" style="color:#111">Retour à la boutique</a>
    </body></html>`,
    { headers: { "Content-Type": "text/html; charset=utf-8" } }
  );
}
