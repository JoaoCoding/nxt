"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { ButtonLink } from "@/components/ui/button";
import { Countdown } from "./countdown";
import { cn } from "@/lib/utils";
import type { HeroSlide } from "@/modules/content/settings";

const ROTATE_MS = 6000;

export function HeroCarousel({
  slides,
  countdowns,
}: {
  slides: HeroSlide[];
  /** Comptes à rebours disponibles, indexés par id ("preorder" inclus). */
  countdowns: Record<string, { target: string; label: string; expiredText?: string }>;
}) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const goTo = useCallback((i: number) => setIndex(((i % slides.length) + slides.length) % slides.length), [slides.length]);

  useEffect(() => {
    if (slides.length < 2 || paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const advance = () => setIndex((i) => (i + 1) % slides.length);
    const timer = setInterval(advance, ROTATE_MS);
    return () => clearInterval(timer);
  }, [slides.length, paused]);

  return (
    <section
      className="relative isolate flex min-h-[420px] items-center overflow-hidden bg-ink text-paper md:min-h-[520px]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-roledescription="carrousel"
    >
      {slides.map((slide, i) => (
        <Image
          key={slide.id}
          src={slide.imageUrl || "/placeholders/hero.svg"}
          alt=""
          fill
          priority={i === 0}
          sizes="100vw"
          className={cn(
            "-z-10 object-cover transition-opacity duration-700",
            i === index ? "opacity-90" : "opacity-0"
          )}
        />
      ))}
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-ink/85 via-ink/50 to-transparent" />

      <div className="nxt-container w-full py-12">
        {slides.map((slide, i) => (
          <div
            key={slide.id}
            aria-hidden={i !== index}
            className={cn("transition-opacity duration-500", i === index ? "opacity-100" : "hidden opacity-0")}
          >
            {slide.eyebrow && <p className="nxt-label mb-4 text-paper/70">{slide.eyebrow}</p>}
            <h1 className="nxt-campaign max-w-xl text-4xl md:text-6xl">{slide.title}</h1>
            {slide.subtitle && <p className="mt-4 max-w-md text-sm leading-relaxed text-paper/75">{slide.subtitle}</p>}
            <div className="mt-7 flex flex-wrap gap-3">
              {slide.ctaLabel && (
                <ButtonLink href={slide.ctaHref || "/shop"} variant="inverse" size="lg">
                  {slide.ctaLabel}
                </ButtonLink>
              )}
              {slide.secondaryLabel && (
                <ButtonLink href={slide.secondaryHref || "/shop"} variant="outlineInverse" size="lg">
                  {slide.secondaryLabel}
                </ButtonLink>
              )}
            </div>
            {slide.countdownId && countdowns[slide.countdownId] && (
              <div className="mt-8">
                <Countdown
                  target={countdowns[slide.countdownId].target}
                  label={countdowns[slide.countdownId].label}
                  expiredText={countdowns[slide.countdownId].expiredText}
                />
              </div>
            )}
          </div>
        ))}

        {slides.length > 1 && (
          <div className="mt-10 flex gap-2">
            {slides.map((slide, i) => (
              <button
                key={slide.id}
                onClick={() => goTo(i)}
                aria-label={`Aller au slide ${i + 1}`}
                aria-current={i === index}
                className={cn(
                  "nxt-focus h-1.5 rounded-full transition-all",
                  i === index ? "w-8 bg-paper" : "w-4 bg-paper/40 hover:bg-paper/70"
                )}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
