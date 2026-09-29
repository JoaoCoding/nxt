"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatMoney } from "@/lib/money";

type Result = {
  id: string;
  name: string;
  slug: string;
  kind: "clothing" | "nutrition";
  priceFromCents: number;
  imageUrl: string | null;
};

const MIN_CHARS = 2;

export function HeaderSearch({
  autoFocus = false,
  onDone,
  className,
}: {
  autoFocus?: boolean;
  onDone?: () => void;
  className?: string;
}) {
  const router = useRouter();
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Result[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [settled, setSettled] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  const trimmed = query.trim();
  const searchable = trimmed.length >= MIN_CHARS;

  // Recherche en temps réel : on attend une courte pause de frappe, et on annule
  // la requête précédente pour qu'une réponse lente n'écrase pas la plus récente.
  useEffect(() => {
    if (!searchable) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(trimmed)}`, { signal: controller.signal });
        if (!res.ok) throw new Error("search failed");
        const data = (await res.json()) as { results: Result[]; total?: number };
        setResults(data.results);
        setTotal(data.total ?? data.results.length);
        setSettled(trimmed);
        setActive(-1);
        setLoading(false);
      } catch (err) {
        if ((err as Error).name !== "AbortError") setLoading(false);
      }
    }, 200);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [trimmed, searchable]);

  useEffect(() => {
    function onPointerDown(e: PointerEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, []);

  function finish() {
    setOpen(false);
    setQuery("");
    setResults([]);
    onDone?.();
  }

  function submit() {
    if (!searchable) return;
    router.push(`/shop?q=${encodeURIComponent(trimmed)}`);
    finish();
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown" && results.length > 0) {
      e.preventDefault();
      setOpen(true);
      setActive((i) => (i + 1) % results.length);
    } else if (e.key === "ArrowUp" && results.length > 0) {
      e.preventDefault();
      setActive((i) => (i <= 0 ? results.length - 1 : i - 1));
    } else if (e.key === "Escape") {
      setOpen(false);
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (active >= 0 && results[active]) {
        router.push(`/products/${results[active].slug}`);
        finish();
      } else {
        submit();
      }
    }
  }

  const showPanel = open && searchable;
  const pending = loading || settled !== trimmed;

  return (
    <div ref={rootRef} className={cn("relative", className)}>
      <div className="relative">
        <Search size={18} strokeWidth={1.75} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
        <input
          type="search"
          role="combobox"
          aria-expanded={showPanel}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
          aria-label="Rechercher un produit"
          autoComplete="off"
          autoFocus={autoFocus}
          value={query}
          placeholder="Rechercher un produit…"
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          className="nxt-focus h-11 w-full rounded-full border border-line bg-bone pl-10 pr-10 text-sm text-ink placeholder:text-muted focus:border-ink focus:bg-paper focus:outline-none [&::-webkit-search-cancel-button]:hidden"
        />
        {query && (
          <button
            type="button"
            aria-label="Effacer la recherche"
            onClick={() => {
              setQuery("");
              setResults([]);
              setOpen(false);
            }}
            className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-muted transition-opacity hover:opacity-60"
          >
            <X size={16} />
          </button>
        )}
      </div>

      {showPanel && (
        <div
          id={listId}
          role="listbox"
          className="absolute inset-x-0 top-full z-50 mt-2 overflow-hidden border border-line bg-paper shadow-[0_16px_32px_-16px_rgba(0,0,0,0.25)]"
        >
          {results.length === 0 ? (
            <p className="px-4 py-5 text-sm text-muted">{pending ? "Recherche…" : `Aucun résultat pour « ${trimmed} »`}</p>
          ) : (
            <>
              <ul className={cn(pending && "opacity-60 transition-opacity")}>
                {results.map((r, i) => (
                  <li key={r.id} id={`${listId}-${i}`} role="option" aria-selected={i === active}>
                    <Link
                      href={`/products/${r.slug}`}
                      onClick={finish}
                      onMouseEnter={() => setActive(i)}
                      className={cn("flex items-center gap-3 px-4 py-2.5", i === active ? "bg-bone" : "hover:bg-bone")}
                    >
                      <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-bone">
                        {r.imageUrl && <Image src={r.imageUrl} alt="" fill sizes="48px" className="object-cover" />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-ink">{r.name}</span>
                        <span className="block text-xs text-muted">{r.kind === "nutrition" ? "Nutrition" : "Vêtements"}</span>
                      </span>
                      {r.priceFromCents > 0 && <span className="shrink-0 text-sm font-medium text-ink">{formatMoney(r.priceFromCents)}</span>}
                    </Link>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={submit}
                className="w-full border-t border-line px-4 py-3 text-left text-xs font-semibold uppercase tracking-[0.14em] text-ink transition-colors hover:bg-bone"
              >
                Voir les {total} résultat{total > 1 ? "s" : ""}
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
