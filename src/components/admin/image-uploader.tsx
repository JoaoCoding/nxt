"use client";

import { useRef, useState } from "react";
import { ImagePlus } from "lucide-react";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";
import { createUploadUrlAction } from "@/modules/admin/uploads/actions";
import { compressImage, formatBytes } from "@/lib/images/compress";
import { cn } from "@/lib/utils";

/** Limite du bucket, appliquée au fichier RÉELLEMENT envoyé (après compression). */
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
/** Garde-fou mémoire navigateur, appliqué au fichier d'origine. */
const MAX_SOURCE_BYTES = 40 * 1024 * 1024;

type Status = { kind: "idle" | "busy" | "error" | "done"; message?: string };

/**
 * Zone de dépôt : on glisse une ou plusieurs images (ou on clique) et l'envoi
 * démarre aussitôt — plus d'étape « choisir puis cliquer ».
 *
 * Upload en deux temps : URL signée côté serveur, puis envoi direct du
 * navigateur vers le bucket (le fichier ne traverse jamais une Server Action,
 * donc pas de limite de taille de corps de requête).
 *
 * `onUploaded` reçoit un FormData contenant `imageUrl` + les champs de
 * `hiddenFields` : c'est l'action serveur qui enregistre l'URL obtenue.
 */
export function ImageUploader({
  folder,
  hiddenFields,
  onUploaded,
  label = "Ajouter des images",
  maxSide = 1800,
  multiple = false,
}: {
  folder: string;
  hiddenFields: Record<string, string>;
  onUploaded: (formData: FormData) => Promise<void>;
  label?: string;
  /** Côté le plus long conservé ; au-delà l'image est redimensionnée. */
  maxSide?: number;
  multiple?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [dragging, setDragging] = useState(false);

  async function uploadOne(file: File): Promise<string | null> {
    if (!file.type.startsWith("image/")) return `${file.name} : ce n'est pas une image.`;
    if (file.size > MAX_SOURCE_BYTES) return `${file.name} : trop lourd (${formatBytes(file.size)}, 40 Mo maximum).`;

    const { file: upload } = await compressImage(file, maxSide);
    // La limite du bucket porte sur ce qui part réellement : une photo brute de
    // 12 Mo qui retombe à 200 Ko doit passer.
    if (upload.size > MAX_UPLOAD_BYTES) return `${file.name} : encore trop lourd après compression (${formatBytes(upload.size)}).`;

    const signed = await createUploadUrlAction(folder, upload.name);
    if (!signed) return `${file.name} : impossible de préparer l'envoi.`;

    const supabase = createBrowserSupabaseClient();
    const { error } = await supabase.storage.from("products").uploadToSignedUrl(signed.path, signed.token, upload, {
      contentType: upload.type,
    });
    if (error) return `${file.name} : envoi échoué (${error.message}).`;

    const formData = new FormData();
    formData.set("imageUrl", signed.publicUrl);
    for (const [key, value] of Object.entries(hiddenFields)) formData.set(key, value);
    await onUploaded(formData);
    return null;
  }

  async function handleFiles(list: FileList | File[]) {
    const files = Array.from(list);
    if (files.length === 0) return;
    const queue = multiple ? files : files.slice(0, 1);
    const errors: string[] = [];

    for (let i = 0; i < queue.length; i++) {
      setStatus({ kind: "busy", message: `Envoi ${i + 1}/${queue.length}…` });
      const err = await uploadOne(queue[i]);
      if (err) errors.push(err);
    }
    if (inputRef.current) inputRef.current.value = "";

    if (errors.length > 0) setStatus({ kind: "error", message: errors.join(" ") });
    else setStatus({ kind: "done", message: queue.length > 1 ? `${queue.length} images ajoutées.` : "Image enregistrée." });
  }

  const busy = status.kind === "busy";

  return (
    <div>
      <label
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (!busy) void handleFiles(e.dataTransfer.files);
        }}
        className={cn(
          "flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed px-4 py-6 text-center transition-colors",
          dragging ? "border-ink bg-accent/10" : "border-black/15 hover:border-ink/50 hover:bg-bone/60",
          busy && "pointer-events-none opacity-60"
        )}
      >
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-bone">
          <ImagePlus size={18} />
        </span>
        <span className="text-sm font-semibold">{busy ? status.message : label}</span>
        <span className="text-xs text-muted">Glisse ici ou clique · converti en WebP automatiquement</span>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple={multiple}
          disabled={busy}
          onChange={(e) => e.target.files && void handleFiles(e.target.files)}
          className="sr-only"
        />
      </label>
      {!busy && status.message && (
        <p className={cn("mt-2 text-xs", status.kind === "error" ? "text-danger" : "text-emerald-700")}>{status.message}</p>
      )}
    </div>
  );
}
