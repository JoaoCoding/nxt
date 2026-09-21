"use server";

import { redirect } from "next/navigation";
import { createServiceClient, createSessionClient } from "@/lib/supabase/server";
import { signInSchema, signUpSchema } from "@/lib/validation/schemas";
import { emit } from "@/lib/events";

export type AuthActionState = { error: string | null };

export async function signUpAction(_prev: AuthActionState, formData: FormData): Promise<AuthActionState> {
  const parsed = signUpSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    firstName: formData.get("firstName"),
    lastName: formData.get("lastName"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Formulaire invalide." };

  const session = await createSessionClient();
  const { data, error } = await session.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: { data: { first_name: parsed.data.firstName, last_name: parsed.data.lastName } },
  });

  if (error) return { error: error.message === "User already registered" ? "Un compte existe déjà avec cet email." : "Impossible de créer le compte." };
  if (!data.user) return { error: "Impossible de créer le compte." };

  const service = createServiceClient();
  await service.from("customers").insert({
    id: data.user.id,
    email: parsed.data.email,
    first_name: parsed.data.firstName,
    last_name: parsed.data.lastName,
  });

  await emit({ type: "customer.created", customerId: data.user.id });

  redirect("/account");
}

export async function signInAction(_prev: AuthActionState, formData: FormData): Promise<AuthActionState> {
  const parsed = signInSchema.safeParse({ email: formData.get("email"), password: formData.get("password") });
  if (!parsed.success) return { error: "Email ou mot de passe invalide." };

  const session = await createSessionClient();
  const { error } = await session.auth.signInWithPassword({ email: parsed.data.email, password: parsed.data.password });
  if (error) return { error: "Email ou mot de passe incorrect." };

  redirect("/account");
}

export async function signOutAction() {
  const session = await createSessionClient();
  await session.auth.signOut();
  redirect("/");
}
