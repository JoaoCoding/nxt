"use server";

import { redirect } from "next/navigation";
import { createServiceClient, createSessionClient } from "@/lib/supabase/server";
import { signInSchema } from "@/lib/validation/schemas";

export type AdminAuthState = { error: string | null };

export async function adminSignInAction(_prev: AdminAuthState, formData: FormData): Promise<AdminAuthState> {
  const parsed = signInSchema.safeParse({ email: formData.get("email"), password: formData.get("password") });
  if (!parsed.success) return { error: "Identifiants invalides." };

  const session = await createSessionClient();
  const { data, error } = await session.auth.signInWithPassword({ email: parsed.data.email, password: parsed.data.password });
  if (error || !data.user) return { error: "Email ou mot de passe incorrect." };

  const service = createServiceClient();
  const { data: admin } = await service.from("admin_users").select("id, is_active").eq("id", data.user.id).maybeSingle();

  if (!admin || !admin.is_active) {
    await session.auth.signOut();
    return { error: "Ce compte n'a pas accès à l'administration NXT." };
  }

  redirect("/admin");
}

export async function adminSignOutAction() {
  const session = await createSessionClient();
  await session.auth.signOut();
  redirect("/admin/login");
}
