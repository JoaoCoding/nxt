"use server";

import { addNewsletterSubscriber } from "@/modules/newsletter/service";
import { sendNewsletterWelcomeEmail } from "@/modules/newsletter/email";
import { normalizeSource, recordPrelaunchAnswers, recordPrelaunchSignup } from "./service";

export type PrelaunchSignupState = { error: string | null; email?: string };
export type PrelaunchSurveyState = { error: string | null; done?: boolean };

/**
 * Inscription depuis la page de pré-ouverture : inscrit l'email à la
 * newsletter (code -10 % personnel + email de bienvenue, comme le popup du
 * site), puis garde la provenance pour les statistiques de pré-ouverture.
 */
export async function prelaunchSignupAction(_prev: PrelaunchSignupState, formData: FormData): Promise<PrelaunchSignupState> {
  // Champ piège invisible : rempli uniquement par les robots.
  if (String(formData.get("company") ?? "")) return { error: null, email: "" };

  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!email) return { error: "Indique ton email." };

  try {
    const { error, alreadySubscribed, code } = await addNewsletterSubscriber(email);
    if (error) return { error };
    if (code && !alreadySubscribed) await sendNewsletterWelcomeEmail(email, code);

    await recordPrelaunchSignup(email, normalizeSource(String(formData.get("source") ?? "")));
    return { error: null, email };
  } catch (err) {
    console.error("[prelaunch] échec de l'inscription", err);
    return { error: "Une erreur est survenue. Réessaie dans un instant." };
  }
}

export async function prelaunchSurveyAction(_prev: PrelaunchSurveyState, formData: FormData): Promise<PrelaunchSurveyState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const interests = formData.getAll("interests").map(String);
  const priceRaw = formData.get("price");
  const price = priceRaw ? String(priceRaw) : null;

  try {
    const { error } = await recordPrelaunchAnswers(email, interests, price);
    if (error) return { error };
    return { error: null, done: true };
  } catch (err) {
    console.error("[prelaunch] échec de l'enregistrement des réponses", err);
    return { error: "Une erreur est survenue. Réessaie dans un instant." };
  }
}
