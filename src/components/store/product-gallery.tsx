"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useVariantSelection } from "./variant-selection";

type GalleryImage = { id: string; url: string; alt: string; variantId: string | null };

/**
 * Galerie produit posée sur le fond noir de la fiche : un rail de vignettes
 * à gauche, une grande photo à droite qui change au clic (registre ESN).
 * Sur mobile, carrousel bord à bord glissable au doigt. Un clic sur la
 * grande photo ouvre la visionneuse plein écran.
 *
 * Une photo sans variante associée (`variantId` nul) est commune à toutes
 * les variantes ; une photo liée à une variante précise (assignée depuis
 * Admin → Produits) n'apparaît que quand cette variante est sélectionnée.
 */
export function ProductGallery({ images, name }: { images: GalleryImage[]; name: string }) {
  const { selectedVariant } = useVariantSelection();
  const all = images.filter((i) => i.url);
  // Repli sur toutes les photos si le filtre ne laisse plus rien (variante
  // sans photo dédiée mais aussi sans photo commune, cas limite à l'admin).
  const filtered = all.filter((i) => !i.variantId || i.variantId === selectedVariant?.id);
  const gallery = filtered.length > 0 ? filtered : all;

  const [active, setActive] = useState(0);
  const [zoomAt, setZoomAt] = useState<number | null>(null);
  const closeZoom = useCallback(() => setZoomAt(null), []);

  // La variante change : on revient à la première photo pertinente plutôt
  // que de rester sur un index qui pointait vers une autre variante.
  // Ajustement pendant le rendu (pas un effet) : React recommande ce
  // pattern pour réinitialiser un état dérivé d'une prop qui change.
  const [trackedVariantId, setTrackedVariantId] = useState(selectedVariant?.id);
  if (selectedVariant?.id !== trackedVariantId) {
    setTrackedVariantId(selectedVariant?.id);
    setActive(0);
  }

  if (gallery.length === 0) {
    return (
      <div className="flex aspect-square items-center justify-center rounded-2xl bg-bone nxt-display text-2xl text-muted">
        NXT
      </div>
    );
  }

  return (
    <>
      <MobileCarousel key={selectedVariant?.id ?? "none"} images={gallery} name={name} onZoom={setZoomAt} />
      <DesktopHero images={gallery} name={name} active={active} onActive={setActive} onZoom={setZoomAt} />
      {zoomAt !== null && <Lightbox images={gallery} name={name} start={zoomAt} onClose={closeZoom} />}
    </>
  );
}

// L'image remplit tout le cadre arrondi : plus de fond gris qui dépasse
// autour d'une photo plus petite que sa case.
const PHOTO = "object-cover";

function DesktopHero({
  images,
  name,
  active,
  onActive,
  onZoom,
}: {
  images: GalleryImage[];
  name: string;
  active: number;
  onActive: (i: number) => void;
  onZoom: (i: number) => void;
}) {
  const many = images.length > 1;

  return (
    <div className="mx-auto hidden max-w-[450px] gap-3 lg:flex">
      {many && (
        <div className="flex max-h-[560px] w-16 shrink-0 flex-col gap-2.5 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {images.map((img, i) => (
            <button
              key={img.id}
              type="button"
              onClick={() => onActive(i)}
              aria-label={`Voir l'image ${i + 1}`}
              aria-current={active === i}
              className={cn(
                "nxt-focus relative aspect-square w-full shrink-0 overflow-hidden rounded-lg bg-bone transition",
                active === i ? "ring-2 ring-paper" : "opacity-60 hover:opacity-100"
              )}
            >
              <Image src={img.url} alt="" fill sizes="64px" className={PHOTO} />
            </button>
          ))}
        </div>
      )}

      <div className="group relative flex-1">
        <button
          type="button"
          onClick={() => onZoom(active)}
          aria-label="Agrandir l'image"
          className="nxt-focus relative block aspect-square w-full cursor-zoom-in overflow-hidden rounded-2xl bg-bone"
        >
          <Image
            src={images[active].url}
            alt={images[active].alt || name}
            fill
            priority
            sizes="55vw"
            className={PHOTO}
          />
        </button>

        {many && (
          <>
            <button
              type="button"
              onClick={() => onActive((active - 1 + images.length) % images.length)}
              aria-label="Image précédente"
              className="nxt-focus absolute left-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-paper opacity-0 shadow-sm transition-opacity group-hover:opacity-100"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              onClick={() => onActive((active + 1) % images.length)}
              aria-label="Image suivante"
              className="nxt-focus absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-paper opacity-0 shadow-sm transition-opacity group-hover:opacity-100"
            >
              <ChevronRight size={16} />
            </button>
          </>
        )}
      </div>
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
        className="flex aspect-square snap-x snap-mandatory overflow-x-auto rounded-2xl bg-bone [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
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
                className={cn("h-1.5 rounded-full transition-all", active === i ? "w-5 bg-paper" : "w-1.5 bg-paper/40")}
              />
            ))}
          </div>
          <span className="absolute right-4 top-4 rounded-full bg-ink/70 px-2.5 py-1 text-[11px] font-semibold tabular-nums text-paper">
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
