"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";

/** Défilement à « forcer » en bas d'une colonne avant que la page ne descende. */
const RESISTANCE = 320;
/** Au-delà de ce silence, l'effort accumulé retombe à zéro. */
const RESET_MS = 450;

/**
 * Deux colonnes qui défilent chacune comme une page à part sur desktop
 * (photos à gauche, infos à droite). Arrivé au bout d'une colonne, la page ne
 * descend pas tout de suite : il faut insister un peu — une petite résistance,
 * matérialisée par une jauge — pour passer à la suite (« Tu aimeras aussi »,
 * pied de page). En remontant, la page revient d'abord en place, puis les
 * colonnes reprennent leur propre défilement. Sur mobile, tout reste empilé.
 */
export function SplitPanes({ left, right }: { left: React.ReactNode; right: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [effort, setEffort] = useState(0);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    const setHeight = () => {
      const header = document.querySelector("header")?.getBoundingClientRect().height ?? 0;
      node.style.setProperty("--pane-h", `${window.innerHeight - header}px`);
    };
    setHeight();
    window.addEventListener("resize", setHeight);

    const desktop = window.matchMedia("(min-width: 1024px)");
    let accumulated = 0;
    let resetTimer: ReturnType<typeof setTimeout> | undefined;

    const onWheel = (e: WheelEvent) => {
      if (!desktop.matches) return;
      const pane = (e.target as Element).closest<HTMLElement>("[data-pane]");
      if (!pane) return;

      const down = e.deltaY > 0;
      const atBottom = pane.scrollTop + pane.clientHeight >= pane.scrollHeight - 1;

      // La page a déjà quitté sa position haute : elle défile librement,
      // et en remontant elle revient en place avant de rendre la main aux colonnes.
      if (window.scrollY > 0) {
        if (down && !atBottom) return;
        e.preventDefault();
        window.scrollBy({ top: e.deltaY });
        return;
      }

      if (!down || !atBottom) {
        accumulated = 0;
        setEffort(0);
        return;
      }

      // Bout de colonne atteint : on retient la page et on accumule l'effort.
      e.preventDefault();
      accumulated += e.deltaY;
      clearTimeout(resetTimer);
      resetTimer = setTimeout(() => {
        accumulated = 0;
        setEffort(0);
      }, RESET_MS);

      if (accumulated >= RESISTANCE) {
        accumulated = 0;
        setEffort(0);
        window.scrollBy({ top: e.deltaY });
      } else {
        setEffort(accumulated / RESISTANCE);
      }
    };

    node.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      window.removeEventListener("resize", setHeight);
      node.removeEventListener("wheel", onWheel);
      clearTimeout(resetTimer);
    };
  }, []);

  const pane =
    "lg:h-full lg:overflow-y-auto lg:overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden";

  return (
    <div
      ref={ref}
      className="relative lg:grid lg:h-[var(--pane-h,calc(100dvh-9rem))] lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]"
    >
      <div data-pane className={pane}>
        {left}
      </div>
      <div data-pane className={pane}>
        {right}
      </div>

      <div
        aria-hidden
        className="pointer-events-none absolute bottom-5 left-1/2 hidden -translate-x-1/2 transition-opacity duration-200 lg:block"
        style={{ opacity: effort > 0 ? 1 : 0 }}
      >
        <div className="flex items-center gap-2 overflow-hidden rounded-full bg-ink px-4 py-2 text-[11px] font-semibold uppercase tracking-wider text-paper shadow-lg">
          <ChevronDown size={14} style={{ transform: `translateY(${effort * 3}px)` }} />
          Continue pour voir la suite
          <span className="relative ml-1 h-1 w-14 overflow-hidden rounded-full bg-paper/25">
            <span className="absolute inset-y-0 left-0 rounded-full bg-paper" style={{ width: `${effort * 100}%` }} />
          </span>
        </div>
      </div>
    </div>
  );
}
