"use client";

import { useEffect, useRef } from "react";

/**
 * Deux colonnes qui défilent chacune de leur côté sur desktop : la hauteur est
 * celle de l'écran moins l'en-tête collant, et chaque colonne a son propre
 * défilement. Arrivé en bas d'une colonne, la molette reprend la page (vers
 * « Tu aimeras aussi » et le pied de page). Sur mobile, tout reste empilé.
 */
export function SplitPanes({ left, right }: { left: React.ReactNode; right: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const update = () => {
      const header = document.querySelector("header")?.getBoundingClientRect().height ?? 0;
      node.style.setProperty("--pane-h", `${window.innerHeight - header}px`);
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  const pane = "lg:h-full lg:overflow-y-auto lg:overscroll-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden";

  return (
    <div
      ref={ref}
      className="lg:grid lg:h-[var(--pane-h,calc(100dvh-9rem))] lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]"
    >
      <div className={pane}>{left}</div>
      <div className={pane}>{right}</div>
    </div>
  );
}
