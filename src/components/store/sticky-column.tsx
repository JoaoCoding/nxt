"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Colonne collante qui reste lisible même plus haute que l'écran : courte, elle
 * se colle sous l'en-tête ; longue, elle défile d'abord avec la page puis se
 * colle par le bas une fois sa fin atteinte (comme la colonne d'achat Gymshark).
 */
export function StickyColumn({ children, className }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [top, setTop] = useState(0);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const update = () => {
      const header = document.querySelector("header")?.getBoundingClientRect().height ?? 0;
      const free = window.innerHeight - node.offsetHeight;
      setTop(free >= header ? header : Math.min(header, free));
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(node);
    window.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
    };
  }, []);

  return (
    <div ref={ref} className={className} style={{ top }}>
      {children}
    </div>
  );
}
