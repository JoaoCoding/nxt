"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { requirePermission } from "@/lib/auth/rbac";
import { parisLocalToIso, PRELAUNCH_PREVIEW_COOKIE } from "@/lib/prelaunch";
import { getPrelaunchConfig, savePrelaunchConfig } from "./settings";

/** Active / désactive la pré-ouverture et règle la date d'ouverture. */
export async function updatePrelaunchSettingsAction(formData: FormData) {
  await requirePermission("promotions:write");
  const current = await getPrelaunchConfig({ fresh: true });

  const opensAtRaw = String(formData.get("opensAt") ?? "").trim();
  await savePrelaunchConfig({
    enabled: formData.get("enabled") === "on",
    opensAt: opensAtRaw ? parisLocalToIso(opensAtRaw) : null,
    previewToken: current.previewToken ?? randomBytes(18).toString("base64url"),
  });

  revalidatePath("/admin/pre-ouverture");
  revalidatePath("/bientot");
}

/** Pose sur CE navigateur le cookie qui laisse voir la vraie boutique, puis l'ouvre. */
export async function startStorePreviewAction() {
  await requirePermission("promotions:read");
  const current = await getPrelaunchConfig({ fresh: true });
  let token = current.previewToken;
  if (!token) {
    token = randomBytes(18).toString("base64url");
    await savePrelaunchConfig({ ...current, previewToken: token });
  }

  (await cookies()).set(PRELAUNCH_PREVIEW_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 30,
    path: "/",
  });
  redirect("/");
}

export async function stopStorePreviewAction() {
  await requirePermission("promotions:read");
  (await cookies()).delete(PRELAUNCH_PREVIEW_COOKIE);
  redirect("/");
}
