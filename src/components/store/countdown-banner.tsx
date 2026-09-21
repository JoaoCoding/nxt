import Link from "next/link";
import { Countdown } from "./countdown";
import type { CountdownEvent } from "@/modules/content/settings";

/**
 * Bandeau de compte à rebours affiché sous l'en-tête, sur tout le site.
 * Piloté depuis Admin → Contenus → Comptes à rebours.
 */
export function CountdownBanner({ event }: { event: CountdownEvent }) {
  const content = (
    <div className="nxt-container flex flex-wrap items-center justify-center gap-x-5 gap-y-2 py-3">
      {event.label && <span className="nxt-label text-paper/80">{event.label}</span>}
      <Countdown target={event.target} tone="dark" expiredText={event.expiredText} size="sm" />
    </div>
  );

  return (
    <div className="border-b border-line bg-ink text-paper">
      {event.href ? (
        <Link href={event.href} className="block transition-opacity hover:opacity-90">
          {content}
        </Link>
      ) : (
        content
      )}
    </div>
  );
}
