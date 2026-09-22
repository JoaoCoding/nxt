"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

type GalleryImage = { id: string; url: string; alt: string };

/**
 * Galerie produit façon Gymshark.
 * - Desktop : les photos défilent avec la page, en motif 2 petites / 1 grande,
 *   pendant que la colonne d'achat reste collée à droite. Un fil vertical
 *   indique la progression dans la galerie.
 * - Mobile : carrousel bord à bord glissable au doigt (scroll-snap natif).
 * Un clic ouvre la visionneuse plein écran.
 */
export function ProductGallery({ images, name }: { images: GalleryImage[]; name: string }) {
  const gallery = images.filter((i) => i.url);
  const [zoomAt, setZoomAt] = useState<number | null>(null);
  const closeZoom = useCallback(() => setZoomAt(null), []);

  if (gallery.length === 0) {
    return (
      <div className="flex aspect-[4/5] items-center justify-center bg-bone nxt-display text-2xl text-muted">NXT</div>
    );
  }

  return (
    <>
      <MobileCarousel images={gallery} name={name} onZoom={setZoomAt} />
      <DesktopGrid images={gallery} name={name} onZoom={setZoomAt} />
      {zoomAt !== null && <Lightbox images={gallery} name={name} start={zoomAt} onClose={closeZoom} />}
    </>
  );
}

/**
 * Motif 2 petites / 1 grande ; une petite restée seule en fin de liste prend
 * toute la largeur. Avec une ou deux photos, on les empile en grand : deux
 * petites vignettes laisseraient un vide sous elles.
 */
function isFull(index: number, total: number) {
  if (total <= 2 || index % 3 === 2) return true;
  return index % 3 === 0 && index === total - 1;
}

function DesktopGrid({ images, name, onZoom }: { images: GalleryImage[]; name: string; onZoom: (i: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const node = ref.current;
    if (!node || images.length < 2) return;
    const update = () => {
      const rect = node.getBoundingClientRect();
      const scrollable = rect.height - window.innerHeight;
      setProgress(scrollable > 0 ? Math.min(1, Math.max(0, -rect.top / scrollable)) : 0);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [images.length]);

  return (
    <div ref={ref} className="relative hidden lg:block">
      <div className="grid grid-cols-2 gap-1">
        {images.map((img, i) => {
          const full = isFull(i, images.length);
          return (
            <button
              key={img.id}
              type="button"
              onClick={() => onZoom(i)}
              aria-label={`Agrandir l'image ${i + 1}`}
              className={cn("relative block cursor-zoom-in overflow-hidden bg-bone", full ? "col-span-2 aspect-[4/5]" : "aspect-[4/5]")}
            >
              <Image
                src={img.url}
                alt={img.alt || name}
                fill
                priority={i < 2}
                sizes={full ? "50vw" : "25vw"}
                className="object-cover"
              />
            </button>
          );
        })}
      </div>

      {images.length > 1 && (
        <div className="pointer-events-none absolute inset-y-0 left-5">
          <div className="sticky top-1/2 h-28 w-[3px] -translate-y-1/2 overflow-hidden rounded-full bg-ink/15">
            <div className="w-full rounded-full bg-ink" style={{ height: `${Math.max(12, progress * 100)}%` }} />
          </div>
        </div>
      )}
    </div>
  );
}

function MobileCarousel({ images, name, onZoom }: { images: GalleryImage[]; name: string; onZoom: (i: number) => void }) {
  const [active, setActive] = useState(0);
  const trackRef = useRef<HTMLDivElement>(null);

  function onScroll() {
    const track = trackRef.current;
    if (!track) return;
    const index = Math.round(track.scrollLeft / track.clientWidth);
    if (index !== active) setActive(index);
  }

  return (
    <div className="relative -mx-4 md:-mx-6 lg:hidden">
      <div
        ref={trackRef}
        onScroll={onScroll}
        className="flex aspect-[4/5] snap-x snap-mandatory overflow-x-auto bg-bone [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {images.map((img, i) => (
          <button
            key={img.id}
            type="button"
            onClick={() => onZoom(i)}
            aria-label={`Agrandir l'image ${i + 1}`}
            className="relative h-full w-full shrink-0 snap-center"
          >
            <Image src={img.url} alt={img.alt || name} fill priority={i === 0} sizes="100vw" className="object-cover" />
          </button>
        ))}
      </div>
      {images.length > 1 && (
        <>
          <div className="absolute inset-x-0 bottom-4 flex justify-center gap-1.5">
            {images.map((img, i) => (
              <span
                key={img.id}
                className={cn("h-1.5 rounded-full transition-all", active === i ? "w-5 bg-ink" : "w-1.5 bg-ink/25")}
              />
            ))}
          </div>
          <span className="absolute right-4 top-4 rounded-full bg-paper/90 px-2.5 py-1 text-[11px] font-semibold tabular-nums">
            {active + 1} / {images.length}
          </span>
        </>
      )}
    </div>
  );
}

const noopSubscribe = () => () => {};

function Lightbox({
  images,
  name,
  start,
  onClose,
}: {
  images: GalleryImage[];
  name: string;
  start: number;
  onClose: () => void;
}) {
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const refs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    refs.current[start]?.scrollIntoView({ block: "start" });
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [start, onClose, mounted]);

  if (!mounted) return null;
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={`Photos — ${name}`} className="fixed inset-0 z-[110] overflow-y-auto bg-paper">
      <button
        type="button"
        onClick={onClose}
        aria-label="Fermer"
        className="nxt-focus fixed right-4 top-4 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-ink text-paper"
      >
        <X size={20} />
      </button>
      <div className="mx-auto flex max-w-5xl flex-col gap-1">
        {images.map((img, i) => (
          <div
            key={img.id}
            ref={(node) => {
              refs.current[i] = node;
            }}
            className="relative aspect-[4/5] w-full bg-bone"
          >
            <Image src={img.url} alt={img.alt || name} fill sizes="(max-width: 1024px) 100vw, 1024px" className="object-cover" />
          </div>
        ))}
      </div>
    </div>,
    document.body
  );
}
