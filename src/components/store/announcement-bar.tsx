"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Check, Copy } from "lucide-react";
import { cn } from "@/lib/utils";
import type { AnnouncementMessage } from "@/modules/content/settings";

/**
 * Bandeau noir du haut : fait défiler plusieurs messages en fondu, comme la
 * barre d'annonces rotative des deux références. Un seul message = pas de JS
 * de rotation. Un message avec un code promo (Admin → Contenus) affiche une
 * pastille cliquable qui copie le code, au lieu de le laisser en texte brut
 * que le client doit recopier à la main.
 */
export function AnnouncementBar({
  messages,
  rotateSeconds,
}: {
  messages: AnnouncementMessage[];
  rotateSeconds: number;
}) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (messages.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const advance = () => setIndex((i) => (i + 1) % messages.length);
    const timer = setInterval(advance, Math.max(2, rotateSeconds) * 1000);
    return () => clearInterval(timer);
  }, [messages.length, rotateSeconds]);

  if (messages.length === 0) return null;

  return (
    <div className="relative bg-ink py-2.5">
      <div className="nxt-container flex min-h-[20px] items-center justify-center">
        {messages.map((message, i) => (
          <div
            key={message.id}
            aria-hidden={i !== index}
            className={cn(
              "flex items-center justify-center gap-2 text-center text-[13px] font-medium text-paper transition-opacity duration-500",
              i === index ? "opacity-100" : "pointer-events-none absolute opacity-0"
            )}
          >
            {message.href ? (
              <Link href={message.href} className="underline-offset-2 hover:underline">
                {message.text}
              </Link>
            ) : (
              <span>{message.text}</span>
            )}
            {message.code && <PromoCodeChip code={message.code} />}
          </div>
        ))}
      </div>
    </div>
  );
}

function PromoCodeChip({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      // Presse-papiers indisponible (permission, contexte non sécurisé…) :
      // le code reste lisible et copiable à la main.
      return;
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <button
      type="button"
      onClick={copy}
      className="nxt-focus inline-flex items-center gap-1 rounded-full border border-paper/40 bg-paper/10 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-paper transition-colors hover:bg-paper/20"
      aria-label={copied ? `Code ${code} copié` : `Copier le code ${code}`}
    >
      {code}
      {copied ? <Check size={12} /> : <Copy size={12} />}
    </button>
  );
}
