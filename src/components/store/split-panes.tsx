"use client";

import { useEffect, useRef } from "react";

/** Reste-t-il de quoi défiler dans ce sens ? */
function canScroll(el: HTMLElement, down: boolean) {
  return down ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0;
}

/**
 * Deux colonnes qui défilent chacune comme une page à part sur desktop
 * (photos à gauche, infos à droite). Une fois les photos au bout, la molette
 * fait défiler les infos : le visiteur ne se retrouve jamais bloqué face au
 * bouton d'achat hors de vue. Quand les infos sont terminées, la page
 * descend vers la suite ; en remontant, elle revient d'abord en place.
 * Sur mobile, tout reste empilé.
 */
export function SplitPanes({ left, right }: { left: React.ReactNode; right: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const leftRef = useRef<HTMLDivElement>(null);
  const rightRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = ref.current;
    const leftPane = leftRef.current;
    const rightPane = rightRef.current;
    if (!node || !leftPane || !rightPane) return;

    const setHeight = () => {
      const header = document.querySelector("header")?.getBoundingClientRect().height ?? 0;
      node.style.setProperty("--pane-h", `${window.innerHeight - header}px`);
    };
    setHeight();
    window.addEventListener("resize", setHeight);

    const desktop = window.matchMedia("(min-width: 1024px)");

    const onWheel = (e: WheelEvent) => {
      if (!desktop.matches) return;
      const target = e.target as Node;
      const pane = leftPane.contains(target) ? leftPane : rightPane.contains(target) ? rightPane : null;
      if (!pane) return;
      const down = e.deltaY > 0;

      // En remontant, la page revient en place avant que les colonnes ne bougent.
      if (!down && window.scrollY > 0) {
        e.preventDefault();
        window.scrollBy({ top: e.deltaY });
        return;
      }

      // La colonne survolée peut encore défiler : comportement natif.
      if (canScroll(pane, down)) return;

      e.preventDefault();
      // Photos au bout : on fait défiler les infos à la place.
      if (pane === leftPane && canScroll(rightPane, down)) {
        rightPane.scrollTop += e.deltaY;
        return;
      }
      // Tout est lu : la page descend vers la suite.
      if (down) window.scrollBy({ top: e.deltaY });
    };

    node.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      window.removeEventListener("resize", setHeight);
      node.removeEventListener("wheel", onWheel);
    };
  }, []);

  const pane =
    "lg:h-full lg:overflow-y-auto lg:overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden";

  return (
    <div
      ref={ref}
      className="lg:grid lg:h-[var(--pane-h,calc(100dvh-9rem))] lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]"
    >
      <div ref={leftRef} className={pane}>
        {left}
      </div>
      <div ref={rightRef} className={pane}>
        {right}
      </div>
    </div>
  );
}
