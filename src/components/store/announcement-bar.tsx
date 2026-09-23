"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import type { AnnouncementMessage } from "@/modules/content/settings";

/**
 * Bandeau noir du haut : fait défiler plusieurs messages en fondu, comme la
 * barre d'annonces rotative des deux références. Un seul message = pas de JS
 * de rotation.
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
              "text-center text-[13px] font-medium text-paper transition-opacity duration-500",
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
          </div>
        ))}
      </div>
    </div>
  );
}
