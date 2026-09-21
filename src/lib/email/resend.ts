import "server-only";
import { Resend } from "resend";

export const EMAIL_FROM = process.env.EMAIL_FROM ?? "NXT <orders@nxt.example>";

let client: Resend | null = null;

/**
 * Instanciation paresseuse : le SDK Resend lève une exception dans son
 * constructeur si la clé API est absente. Si on l'instanciait au niveau
 * module, le simple fait d'importer ce fichier (ex. depuis instrumentation.ts
 * au démarrage du serveur) ferait planter tout le serveur dès qu'il n'y a
 * pas de RESEND_API_KEY configurée — même quand aucun email n'est envoyé.
 * On ne crée donc le client qu'au premier envoi réel.
 */
export function getResendClient(): Resend | null {
  if (!process.env.RESEND_API_KEY) {
    console.warn("[email] RESEND_API_KEY manquante — envoi d'email ignoré.");
    return null;
  }
  if (!client) client = new Resend(process.env.RESEND_API_KEY);
  return client;
}
