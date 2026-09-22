"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Galerie produit : miniatures verticales à gauche sur desktop (registre ESN),
 * visuel principal glissable au doigt sur mobile. Le défilement natif
 * (scroll-snap) porte le swipe : pas de librairie, et l'image active se déduit
 * simplement de la position de défilement.
 */
export function ProductGallery({ images, name }: { images: { id: string; url: string; alt: string }[]; name: string }) {
  const [active, setActive] = useState(0);
  const trackRef = useRef<HTMLDivElement>(null);
  const gallery = images.length > 0 ? images : [{ id: "placeholder", url: "", alt: name }];
  const many = gallery.length > 1;

  function goTo(index: number) {
    const track = trackRef.current;
    if (!track) return;
    const next = (index + gallery.length) % gallery.length;
    track.scrollTo({ left: next * track.clientWidth, behavior: "smooth" });
    setActive(next);
  }

  function onScroll() {
    const track = trackRef.current;
    if (!track) return;
    const index = Math.round(track.scrollLeft / track.clientWidth);
    if (index !== active) setActive(index);
  }

  return (
    <div className="flex gap-4">
      {many && (
        <div className="hidden w-20 shrink-0 flex-col gap-3 md:flex">
          {gallery.map((img, i) => (
            <button
              key={img.id}
              type="button"
              onClick={() => goTo(i)}
              aria-label={`Voir l'image ${i + 1}`}
              aria-current={active === i}
              className={cn(
                "nxt-focus relative aspect-square w-full overflow-hidden rounded-lg bg-bone ring-offset-2 transition",
                active === i ? "ring-2 ring-ink" : "opacity-70 hover:opacity-100"
              )}
            >
              <Image src={img.url} alt="" fill sizes="80px" className="object-cover" />
            </button>
          ))}
        </div>
      )}

      <div className="group relative min-w-0 flex-1">
        <div
          ref={trackRef}
          onScroll={onScroll}
          className="flex aspect-square w-full snap-x snap-mandatory overflow-x-auto overflow-y-hidden rounded-2xl bg-bone [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {gallery.map((img, i) => (
            <div key={img.id} className="relative h-full w-full shrink-0 snap-center">
              {img.url ? (
                <Image
                  src={img.url}
                  alt={img.alt || name}
                  fill
                  sizes="(max-width: 1024px) 100vw, 55vw"
                  priority={i === 0}
                  className="object-cover"
                />
              ) : (
                <div className="flex h-full items-center justify-center nxt-display text-2xl text-muted">NXT</div>
              )}
            </div>
          ))}
        </div>

        {many && (
          <>
            <button
              type="button"
              onClick={() => goTo(active - 1)}
              aria-label="Image précédente"
              className="nxt-focus absolute left-3 top-1/2 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-paper shadow-sm transition-opacity md:flex md:opacity-0 md:group-hover:opacity-100"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              onClick={() => goTo(active + 1)}
              aria-label="Image suivante"
              className="nxt-focus absolute right-3 top-1/2 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-paper shadow-sm transition-opacity md:flex md:opacity-0 md:group-hover:opacity-100"
            >
              <ChevronRight size={18} />
            </button>
            <div className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5 md:hidden">
              {gallery.map((img, i) => (
                <span
                  key={img.id}
                  className={cn("h-1.5 rounded-full transition-all", active === i ? "w-5 bg-ink" : "w-1.5 bg-ink/25")}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
