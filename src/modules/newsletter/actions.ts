"use server";

import { sendNewsletterWelcomeEmail } from "./email";
import { addNewsletterSubscriber } from "./service";

export type NewsletterState = {
  error: string | null;
  success?: boolean;
  code?: string;
};

/** Action publique : n'importe quel visiteur peut s'inscrire depuis le popup. */
export async function subscribeNewsletterAction(_prev: NewsletterState, formData: FormData): Promise<NewsletterState> {
  const email = String(formData.get("email") ?? "").trim();
  if (!email) return { error: "Indiquez votre email." };

  const { error, alreadySubscribed, code } = await addNewsletterSubscriber(email);
  if (error) return { error };
  if (!code) return { error: "Impossible de générer votre code. Merci de réessayer." };

  // Un email déjà inscrit peut revoir son code (formulaire resoumis) — mais on
  // ne renvoie pas l'email de bienvenue à chaque nouvelle tentative.
  if (!alreadySubscribed) {
    await sendNewsletterWelcomeEmail(email, code);
  }

  return { error: null, success: true, code };
}
