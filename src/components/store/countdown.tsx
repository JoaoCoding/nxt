"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

function getRemaining(target: string) {
  const diff = Math.max(0, new Date(target).getTime() - Date.now());
  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
    seconds: Math.floor((diff / 1000) % 60),
    done: diff <= 0,
  };
}

/**
 * Compte à rebours. Rendu vide côté serveur (l'heure du serveur et celle du
 * visiteur diffèrent : afficher une valeur au premier rendu provoquerait un
 * écart d'hydratation), puis mis à jour chaque seconde côté client.
 *
 * `tone` adapte le contraste : "dark" pour une pose sur fond noir ou photo,
 * "light" pour un fond clair.
 */
export function Countdown({
  target,
  label,
  tone = "dark",
  expiredText,
  size = "md",
}: {
  target: string;
  label?: string;
  tone?: "dark" | "light";
  expiredText?: string;
  size?: "sm" | "md";
}) {
  const [remaining, setRemaining] = useState<ReturnType<typeof getRemaining> | null>(() => null);

  useEffect(() => {
    const tick = () => setRemaining(getRemaining(target));
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [target]);

  if (!remaining) return null;

  if (remaining.done) {
    if (!expiredText) return null;
    return <p className={cn("text-sm font-semibold", tone === "dark" ? "text-paper" : "text-ink")}>{expiredText}</p>;
  }

  const units = [
    { value: remaining.days, label: "j" },
    { value: remaining.hours, label: "h" },
    { value: remaining.minutes, label: "min" },
    { value: remaining.seconds, label: "s" },
  ];

  return (
    <div>
      {label && <p className={cn("nxt-label mb-2", tone === "dark" ? "text-paper/70" : "text-muted")}>{label}</p>}
      <div className={cn("flex", size === "sm" ? "gap-1.5" : "gap-2")}>
        {units.map((unit) => (
          <div
            key={unit.label}
            className={cn(
              "flex flex-col items-center rounded-lg",
              size === "sm" ? "min-w-11 px-2 py-1" : "min-w-14 px-3 py-2",
              tone === "dark" ? "bg-paper/10" : "bg-ink"
            )}
          >
            <span className={cn("nxt-display tabular-nums text-paper", size === "sm" ? "text-base" : "text-xl")}>
              {String(unit.value).padStart(2, "0")}
            </span>
            <span className="text-[10px] uppercase tracking-wide text-paper/60">{unit.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
