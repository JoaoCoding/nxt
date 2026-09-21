"use client";

import { useEffect, useState } from "react";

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
 * Compte à rebours pour une fin de précommande / drop. Rendu initial neutre
 * côté serveur (évite un mismatch d'hydratation), puis se met à jour côté
 * client toutes les secondes.
 *
 * Conçu pour un fond sombre (blocs en `bg-paper/10`) — à utiliser sur une
 * section `bg-ink`, jamais directement sur fond clair.
 */
export function Countdown({ target, label }: { target: string; label?: string }) {
  const [remaining, setRemaining] = useState<ReturnType<typeof getRemaining> | null>(() => null);

  useEffect(() => {
    const tick = () => setRemaining(getRemaining(target));
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [target]);

  if (!remaining || remaining.done) return null;

  const units = [
    { value: remaining.days, label: "j" },
    { value: remaining.hours, label: "h" },
    { value: remaining.minutes, label: "min" },
    { value: remaining.seconds, label: "s" },
  ];

  return (
    <div>
      {label && <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-paper/60">{label}</p>}
      <div className="flex gap-2">
        {units.map((unit) => (
          <div key={unit.label} className="flex min-w-14 flex-col items-center rounded-lg bg-paper/10 px-3 py-2">
            <span className="font-display text-xl font-black tabular-nums text-volt">{String(unit.value).padStart(2, "0")}</span>
            <span className="text-[10px] uppercase tracking-wide text-paper/60">{unit.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
