"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

type GalleryImage = { id: string; url: string; alt: string };

/**
 * Galerie produit façon Gymshark.
 * - Desktop : grille de vignettes dans sa propre colonne défilante (cf. SplitPanes).
 * - Mobile : carrousel glissable au doigt (scroll-snap natif).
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
 * Grille de 2 colonnes à vignettes carrées. Avec un nombre impair de photos,
 * la première prend toute la largeur (en paysage) pour ne pas laisser de trou.
 */
function isWide(index: number, total: number) {
  return index === 0 && total % 2 === 1;
}

/**
 * Le produit est affiché en entier (`object-contain` + marge) plutôt que
 * recadré, et `mix-blend-multiply` fond le fond blanc des photos dans le gris
 * de la vignette.
 */
const PHOTO = "object-contain p-[9%] mix-blend-multiply";

function DesktopGrid({ images, name, onZoom }: { images: GalleryImage[]; name: string; onZoom: (i: number) => void }) {
  return (
    <div className="hidden grid-cols-2 gap-3 lg:grid">
      {images.map((img, i) => {
        const wide = isWide(i, images.length);
        return (
          <button
            key={img.id}
            type="button"
            onClick={() => onZoom(i)}
            aria-label={`Agrandir l'image ${i + 1}`}
            className={cn(
              "nxt-focus relative block cursor-zoom-in overflow-hidden rounded-xl bg-bone",
              wide ? "col-span-2 aspect-[4/3]" : "aspect-square"
            )}
          >
            <Image
              src={img.url}
              alt={img.alt || name}
              fill
              priority={i < 2}
              sizes={wide ? "50vw" : "25vw"}
              className={cn(PHOTO, "transition-transform duration-500 hover:scale-[1.03]")}
            />
          </button>
        );
      })}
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
    <div className="relative lg:hidden">
      <div
        ref={trackRef}
        onScroll={onScroll}
        className="flex aspect-square snap-x rounded-xl snap-mandatory overflow-x-auto bg-bone [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {images.map((img, i) => (
          <button
            key={img.id}
            type="button"
            onClick={() => onZoom(i)}
            aria-label={`Agrandir l'image ${i + 1}`}
            className="relative h-full w-full shrink-0 snap-center"
          >
            <Image src={img.url} alt={img.alt || name} fill priority={i === 0} sizes="100vw" className={PHOTO} />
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
      <div className="mx-auto flex max-w-3xl flex-col gap-2 p-4">
        {images.map((img, i) => (
          <div
            key={img.id}
            ref={(node) => {
              refs.current[i] = node;
            }}
            className="relative aspect-square w-full bg-bone"
          >
            <Image src={img.url} alt={img.alt || name} fill sizes="(max-width: 1024px) 100vw, 1024px" className="object-contain p-[6%] mix-blend-multiply" />
          </div>
        ))}
      </div>
    </div>,
    document.body
  );
}
