"use client";

import { useRef, useState } from "react";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";
import { createUploadUrlAction } from "@/modules/admin/uploads/actions";
import { Button } from "@/components/ui/button";
import { compressImage, formatBytes } from "@/lib/images/compress";

/** Limite du bucket, appliquée au fichier RÉELLEMENT envoyé (après compression). */
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
/** Garde-fou mémoire navigateur, appliqué au fichier d'origine. */
const MAX_SOURCE_BYTES = 40 * 1024 * 1024;

/**
 * Upload d'image en deux temps : on demande une URL signée au serveur, puis le
 * navigateur envoie le fichier directement au bucket. Le fichier ne traverse
 * jamais une Server Action, donc la limite de taille du corps de requête ne
 * s'applique pas.
 *
 * `onUploaded` reçoit un FormData contenant `imageUrl` + les champs de
 * `hiddenFields` : c'est l'action serveur qui enregistre l'URL obtenue.
 */
export function ImageUploader({
  folder,
  hiddenFields,
  onUploaded,
  label = "Uploader une image",
  maxSide = 1800,
}: {
  folder: string;
  hiddenFields: Record<string, string>;
  onUploaded: (formData: FormData) => Promise<void>;
  label?: string;
  /** Côté le plus long conservé ; au-delà l'image est redimensionnée. */
  maxSide?: number;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<{ kind: "idle" | "busy" | "error" | "done"; message?: string }>({ kind: "idle" });

  async function handleUpload() {
    const file = inputRef.current?.files?.[0];
    if (!file) return setStatus({ kind: "error", message: "Choisissez un fichier." });
    if (!file.type.startsWith("image/")) return setStatus({ kind: "error", message: "Le fichier doit être une image." });
    if (file.size > MAX_SOURCE_BYTES) {
      return setStatus({ kind: "error", message: `Fichier trop lourd (${formatBytes(file.size)}, 40 Mo maximum).` });
    }

    setStatus({ kind: "busy", message: "Optimisation de l'image…" });
    const { file: upload, originalBytes, finalBytes, compressed } = await compressImage(file, maxSide);

    // La limite du bucket porte sur ce qui part réellement : une photo brute de
    // 12 Mo qui retombe à 200 Ko doit passer.
    if (upload.size > MAX_UPLOAD_BYTES) {
      return setStatus({ kind: "error", message: `Image encore trop lourde après compression (${formatBytes(upload.size)}).` });
    }

    setStatus({ kind: "busy", message: "Envoi en cours…" });
    const signed = await createUploadUrlAction(folder, upload.name);
    if (!signed) return setStatus({ kind: "error", message: "Impossible de préparer l'upload." });

    const supabase = createBrowserSupabaseClient();
    const { error } = await supabase.storage.from("products").uploadToSignedUrl(signed.path, signed.token, upload, {
      contentType: upload.type,
    });
    if (error) return setStatus({ kind: "error", message: `Envoi échoué : ${error.message}` });

    const formData = new FormData();
    formData.set("imageUrl", signed.publicUrl);
    for (const [key, value] of Object.entries(hiddenFields)) formData.set(key, value);

    await onUploaded(formData);
    if (inputRef.current) inputRef.current.value = "";
    setStatus({
      kind: "done",
      message: compressed
        ? `Image mise à jour — ${formatBytes(originalBytes)} compressée en ${formatBytes(finalBytes)}.`
        : "Image mise à jour.",
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        onChange={() => setStatus({ kind: "idle" })}
        className="nxt-focus w-full rounded-lg border border-line bg-paper px-3 py-2 text-xs text-ink file:mr-3 file:rounded-full file:border-0 file:bg-ink file:px-3 file:py-1 file:text-[11px] file:font-semibold file:text-paper"
      />
      <Button type="button" size="sm" variant="subtle" onClick={handleUpload} disabled={status.kind === "busy"}>
        {status.kind === "busy" ? "Envoi…" : label}
      </Button>
      {status.kind === "idle" && (
        <p className="text-[11px] text-muted">Redimensionnée et convertie en WebP automatiquement.</p>
      )}
      {status.message && (
        <p className={status.kind === "error" ? "text-xs text-danger" : "text-xs text-muted"}>{status.message}</p>
      )}
    </div>
  );
}
