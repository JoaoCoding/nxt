"use client";

import { useState } from "react";
import { Share2 } from "lucide-react";

/** Partage natif sur mobile, copie du lien ailleurs. */
export function ShareButton({ title }: { title: string }) {
  const [copied, setCopied] = useState(false);

  async function share() {
    const url = window.location.href;
    if (navigator.share) {
      await navigator.share({ title, url }).catch(() => {});
      return;
    }
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <button
      type="button"
      onClick={share}
      className="nxt-focus flex w-full items-center justify-between py-4 text-sm font-bold"
    >
      {copied ? "Lien copié" : "Partager"}
      <Share2 size={17} />
    </button>
  );
}
