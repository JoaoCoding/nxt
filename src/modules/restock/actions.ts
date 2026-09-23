"use server";

import { addRestockSubscriber } from "./service";

export type RestockState = { error: string | null; success?: boolean };

/** Action publique (pas d'admin ici) : n'importe quel visiteur peut s'inscrire. */
export async function subscribeRestockAction(_prev: RestockState, formData: FormData): Promise<RestockState> {
  const variantId = String(formData.get("variantId") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  if (!variantId || !email) return { error: "Indiquez votre email." };

  const { error } = await addRestockSubscriber(variantId, email);
  if (error) return { error };
  return { error: null, success: true };
}
