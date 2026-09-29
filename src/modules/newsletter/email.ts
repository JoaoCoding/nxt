import "server-only";

import { getResendClient, EMAIL_FROM } from "@/lib/email/resend";
import { NEWSLETTER_DISCOUNT_PERCENT, SITE_URL } from "@/lib/constants";
import { NewsletterWelcomeEmail } from "@/modules/notifications/templates/newsletter-welcome";

/**
 * Envoi direct (pas via lib/events.ts) : même raison que
 * modules/restock/service.ts — le bus d'événements en mémoire n'est pas fiable
 * entre le contexte d'instrumentation et celui d'une Server Action sous
 * Turbopack en dev. Ne bloque jamais l'inscription : une erreur d'envoi est
 * seulement journalisée.
 */
export async function sendNewsletterWelcomeEmail(email: string, code: string): Promise<void> {
  const resend = getResendClient();
  if (!resend) return;

  try {
    await resend.emails.send({
      from: EMAIL_FROM,
      to: email,
      subject: `Votre code -${NEWSLETTER_DISCOUNT_PERCENT}% chez NXT`,
      react: NewsletterWelcomeEmail({
        code,
        percent: NEWSLETTER_DISCOUNT_PERCENT,
        unsubscribeUrl: `${SITE_URL}/api/newsletter/unsubscribe?email=${encodeURIComponent(email)}`,
      }),
    });
  } catch (err) {
    console.error("[newsletter] échec de l'envoi de l'email de bienvenue", err);
  }
}
