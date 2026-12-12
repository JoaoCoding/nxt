"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { Check, ChevronDown, ChevronUp, Trash2, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { BulkVariantsResult, VariantRowInput } from "@/modules/admin/products/actions";

export type VariantRow = {
  id: string;
  title: string | null;
  sku: string;
  price_cents: number;
  compare_at_price_cents: number | null;
  available_stock: number;
  is_active: boolean;
  allow_preorder: boolean;
};

/** Valeurs éditables, gardées sous forme de texte pour que la saisie reste fluide. */
type Fields = { sku: string; price: string; compare: string; stock: string; isActive: boolean; allowPreorder: boolean };
type Col = "sku" | "price" | "compare" | "stock";
type BulkField = "price" | "compare" | "stock";

const GRID = "lg:grid-cols-[28px_24px_minmax(90px,1fr)_minmax(110px,1.2fr)_96px_96px_80px_60px_60px_36px]";

const toBase = (v: VariantRow): Fields => ({
  sku: v.sku,
  price: (v.price_cents / 100).toFixed(2),
  compare: v.compare_at_price_cents ? (v.compare_at_price_cents / 100).toFixed(2) : "",
  stock: String(v.available_stock),
  isActive: v.is_active,
  allowPreorder: v.allow_preorder,
});

function same<K extends keyof Fields>(key: K, a: Fields[K], b: Fields[K]) {
  if (key === "price" || key === "compare" || key === "stock") {
    const x = String(a).trim();
    const y = String(b).trim();
    return x === y || (x !== "" && y !== "" && Number(x.replace(",", ".")) === Number(y.replace(",", ".")));
  }
  return a === b;
}

const num = (s: string) => Number(s.trim().replace(",", "."));

/** Colonnes invalides d'une ligne (champ vide ou nombre incorrect). */
function invalidCols(f: Fields): Set<Col> {
  const bad = new Set<Col>();
  if (!f.sku.trim()) bad.add("sku");
  if (f.price.trim() === "" || !Number.isFinite(num(f.price)) || num(f.price) < 0) bad.add("price");
  if (f.compare.trim() !== "" && (!Number.isFinite(num(f.compare)) || num(f.compare) < 0)) bad.add("compare");
  if (f.stock.trim() === "" || !Number.isInteger(num(f.stock)) || num(f.stock) < 0) bad.add("stock");
  return bad;
}

function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative h-6 w-11 shrink-0 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/50",
        checked ? "bg-ink" : "bg-neutral-300"
      )}
    >
      <span className={cn("absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform", checked && "translate-x-5")} />
    </button>
  );
}

function CellLabel({ children }: { children: React.ReactNode }) {
  return <span className="mb-1 block text-[11px] font-semibold text-muted lg:hidden">{children}</span>;
}

export function VariantsTable({
  productId,
  variants,
  onSave,
  onDelete,
  onMove,
}: {
  productId: string;
  variants: VariantRow[];
  onSave: (productId: string, rows: VariantRowInput[]) => Promise<BulkVariantsResult>;
  onDelete: (formData: FormData) => Promise<void>;
  onMove: (variantId: string, direction: "up" | "down") => Promise<void>;
}) {
  // On ne stocke que ce qui a changé, par id : un déplacement ou un rafraîchissement
  // ne fait donc jamais perdre les modifications en cours.
  const [edits, setEdits] = useState<Record<string, Partial<Fields>>>({});
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkField, setBulkField] = useState<BulkField>("price");
  const [bulkMode, setBulkMode] = useState<"set" | "add">("set");
  const [bulkValue, setBulkValue] = useState("");
  const [status, setStatus] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const baseById = useMemo(() => new Map(variants.map((v) => [v.id, toBase(v)])), [variants]);
  const current = (id: string): Fields => ({ ...baseById.get(id)!, ...edits[id] });

  const dirtyIds = variants.map((v) => v.id).filter((id) => edits[id]);
  const hasInvalid = dirtyIds.some((id) => invalidCols(current(id)).size > 0);
  const dirty = dirtyIds.length > 0;

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function setField<K extends keyof Fields>(id: string, key: K, value: Fields[K]) {
    setStatus(null);
    setEdits((prev) => {
      const base = baseById.get(id);
      if (!base) return prev;
      const next = { ...prev[id] } as Partial<Fields>;
      if (same(key, value, base[key])) delete next[key];
      else next[key] = value;
      const out = { ...prev };
      if (Object.keys(next).length > 0) out[id] = next;
      else delete out[id];
      return out;
    });
  }

  const targets = selected.size > 0 ? variants.filter((v) => selected.has(v.id)) : variants;
  const bulkValid =
    bulkField === "compare"
      ? bulkValue.trim() === "" || (Number.isFinite(num(bulkValue)) && num(bulkValue) >= 0)
      : bulkValue.trim() !== "" && Number.isFinite(num(bulkValue)) && num(bulkValue) >= 0 && (bulkField !== "stock" || Number.isInteger(num(bulkValue)));

  function applyBulk() {
    if (!bulkValid) return;
    for (const v of targets) {
      if (bulkField === "stock" && bulkMode === "add") {
        setField(v.id, "stock", String(Math.max(0, Math.round(num(current(v.id).stock) + num(bulkValue)))));
      } else if (bulkField === "stock") {
        setField(v.id, "stock", String(Math.round(num(bulkValue))));
      } else {
        setField(v.id, bulkField, bulkValue.trim() === "" ? "" : num(bulkValue).toFixed(2));
      }
    }
  }

  function setActiveForTargets(value: boolean) {
    for (const v of targets) setField(v.id, "isActive", value);
  }

  function save() {
    const rows: VariantRowInput[] = dirtyIds.map((id) => {
      const f = current(id);
      return {
        id,
        sku: f.sku.trim(),
        price: num(f.price),
        compareAtPrice: f.compare.trim() === "" ? null : num(f.compare),
        availableStock: num(f.stock),
        isActive: f.isActive,
        allowPreorder: f.allowPreorder,
      };
    });
    startTransition(async () => {
      const result = await onSave(productId, rows);
      if (result.error) {
        setStatus({ kind: "error", text: result.error });
        return;
      }
      setEdits({});
      setStatus({ kind: "ok", text: `${result.updated} variante${result.updated > 1 ? "s" : ""} enregistrée${result.updated > 1 ? "s" : ""}.` });
    });
  }

  function remove(v: VariantRow) {
    if (!window.confirm(`Supprimer la variante « ${v.title ?? v.sku} » ?`)) return;
    const fd = new FormData();
    fd.set("variantId", v.id);
    fd.set("productId", productId);
    startTransition(async () => {
      await onDelete(fd);
      setEdits((prev) => Object.fromEntries(Object.entries(prev).filter(([id]) => id !== v.id)));
      setSelected((prev) => {
        const next = new Set(prev);
        next.delete(v.id);
        return next;
      });
    });
  }

  /** « Entrée » descend à la même colonne de la ligne suivante, comme dans un tableur. */
  function onCellKey(e: React.KeyboardEvent<HTMLInputElement>, row: number, col: Col) {
    if (e.key !== "Enter") return;
    e.preventDefault();
    const next = document.querySelector<HTMLInputElement>(`[data-row="${row + (e.shiftKey ? -1 : 1)}"][data-col="${col}"]`);
    next?.focus();
  }

  const allSelected = variants.length > 0 && selected.size === variants.length;

  const cellInput = (id: string, row: number, col: Col, f: Fields, bad: Set<Col>, opts: { numeric?: boolean; placeholder?: string; stockLow?: boolean } = {}) => (
    <input
      data-row={row}
      data-col={col}
      value={col === "sku" ? f.sku : col === "price" ? f.price : col === "compare" ? f.compare : f.stock}
      onChange={(e) => setField(id, col === "compare" ? "compare" : col, e.target.value)}
      onKeyDown={(e) => onCellKey(e, row, col)}
      onFocus={(e) => e.currentTarget.select()}
      inputMode={opts.numeric ? (col === "stock" ? "numeric" : "decimal") : undefined}
      placeholder={opts.placeholder}
      aria-invalid={bad.has(col) || undefined}
      className={cn(
        "h-9 w-full min-w-0 rounded-lg border border-black/10 bg-white px-2.5 text-sm",
        opts.numeric && "tabular-nums",
        col === "sku" && "text-xs",
        opts.stockLow && "border-amber-300 bg-amber-50/60",
        bad.has(col) && "border-red-400 bg-red-50"
      )}
    />
  );

  return (
    <div>
      {/* Outils : appliquer une valeur à la sélection (ou à toutes les variantes) */}
      <div className="mb-4 flex flex-wrap items-center gap-2 rounded-2xl bg-bone/70 p-3">
        <span className="flex items-center gap-1.5 text-xs font-semibold">
          <Wand2 size={14} /> Modifier en lot
        </span>
        <select
          value={bulkField}
          onChange={(e) => {
            setBulkField(e.target.value as BulkField);
            setBulkMode("set");
          }}
          className="h-9 rounded-lg border border-black/10 bg-white px-2 text-xs"
          aria-label="Champ à modifier"
        >
          <option value="price">Prix</option>
          <option value="compare">Prix barré</option>
          <option value="stock">Stock</option>
        </select>
        {bulkField === "stock" && (
          <select
            value={bulkMode}
            onChange={(e) => setBulkMode(e.target.value as "set" | "add")}
            className="h-9 rounded-lg border border-black/10 bg-white px-2 text-xs"
            aria-label="Mode"
          >
            <option value="set">Définir à</option>
            <option value="add">Ajouter</option>
          </select>
        )}
        <input
          value={bulkValue}
          onChange={(e) => setBulkValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              applyBulk();
            }
          }}
          inputMode="decimal"
          placeholder={bulkField === "compare" ? "vide = retirer" : "valeur"}
          aria-label="Valeur"
          className="h-9 w-28 rounded-lg border border-black/10 bg-white px-2.5 text-sm tabular-nums"
        />
        <Button type="button" size="sm" variant="primary" disabled={!bulkValid} onClick={applyBulk}>
          Appliquer à {selected.size > 0 ? `${selected.size} sélectionnée${selected.size > 1 ? "s" : ""}` : "toutes"}
        </Button>
        <span className="mx-1 hidden h-5 w-px bg-black/10 sm:block" />
        <Button type="button" size="sm" variant="subtle" onClick={() => setActiveForTargets(true)}>
          Activer
        </Button>
        <Button type="button" size="sm" variant="subtle" onClick={() => setActiveForTargets(false)}>
          Désactiver
        </Button>
      </div>

      {/* En-tête du tableau */}
      <div className={cn("mb-1 hidden items-center gap-3 px-3 text-[11px] font-semibold uppercase tracking-wide text-muted lg:grid", GRID)}>
        <input
          type="checkbox"
          checked={allSelected}
          onChange={() => setSelected(allSelected ? new Set() : new Set(variants.map((v) => v.id)))}
          aria-label="Tout sélectionner"
          className="h-4 w-4"
        />
        <span />
        <span>Variante</span>
        <span>SKU</span>
        <span>Prix €</span>
        <span>Prix barré €</span>
        <span>Stock</span>
        <span>Actif</span>
        <span>Préco.</span>
        <span />
      </div>

      <div className="flex flex-col gap-2">
        {variants.map((v, row) => {
          const f = current(v.id);
          const bad = invalidCols(f);
          const isDirty = Boolean(edits[v.id]);
          const price = num(f.price);
          const compare = num(f.compare);
          const hasDiscount = f.compare.trim() !== "" && Number.isFinite(compare) && Number.isFinite(price) && compare > price;
          const lowStock = Number.isFinite(num(f.stock)) && num(f.stock) <= 5;
          return (
            <div
              key={v.id}
              className={cn(
                "grid grid-cols-2 items-end gap-3 rounded-2xl border border-black/[0.07] p-3 transition-colors lg:items-center lg:py-2",
                GRID,
                isDirty && "border-l-4 border-l-accent bg-accent/[0.06]",
                !f.isActive && !isDirty && "bg-bone/50"
              )}
            >
              <div className="col-span-2 flex items-center justify-between gap-2 lg:contents">
                <div className="flex items-center gap-2 lg:contents">
                  <input
                    type="checkbox"
                    checked={selected.has(v.id)}
                    onChange={() =>
                      setSelected((prev) => {
                        const next = new Set(prev);
                        if (next.has(v.id)) next.delete(v.id);
                        else next.add(v.id);
                        return next;
                      })
                    }
                    aria-label={`Sélectionner ${v.title ?? v.sku}`}
                    className="h-4 w-4"
                  />
                  <div className="flex flex-col">
                    <button
                      type="button"
                      disabled={row === 0 || pending}
                      onClick={() => startTransition(() => onMove(v.id, "up"))}
                      aria-label={`Monter ${v.title ?? v.sku}`}
                      className="flex h-4 w-6 items-center justify-center rounded text-muted hover:bg-bone hover:text-ink disabled:opacity-25"
                    >
                      <ChevronUp size={14} />
                    </button>
                    <button
                      type="button"
                      disabled={row === variants.length - 1 || pending}
                      onClick={() => startTransition(() => onMove(v.id, "down"))}
                      aria-label={`Descendre ${v.title ?? v.sku}`}
                      className="flex h-4 w-6 items-center justify-center rounded text-muted hover:bg-bone hover:text-ink disabled:opacity-25"
                    >
                      <ChevronDown size={14} />
                    </button>
                  </div>
                  <p className="flex min-w-0 flex-wrap items-center gap-1.5 text-sm font-bold">
                    <span className="truncate">{v.title ?? "Variante"}</span>
                    {hasDiscount && (
                      <span className="rounded-full bg-red-50 px-1.5 py-0.5 text-[10px] font-bold text-red-700">-{Math.round(((compare - price) / compare) * 100)}%</span>
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => remove(v)}
                  disabled={pending}
                  aria-label={`Supprimer ${v.title ?? v.sku}`}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-red-50 hover:text-danger lg:hidden"
                >
                  <Trash2 size={15} />
                </button>
              </div>

              <label className="col-span-2 lg:col-span-1">
                <CellLabel>SKU</CellLabel>
                {cellInput(v.id, row, "sku", f, bad, { placeholder: "SKU" })}
              </label>
              <label>
                <CellLabel>Prix (€)</CellLabel>
                {cellInput(v.id, row, "price", f, bad, { numeric: true })}
              </label>
              <label>
                <CellLabel>Prix barré (€)</CellLabel>
                {cellInput(v.id, row, "compare", f, bad, { numeric: true, placeholder: "—" })}
              </label>
              <label>
                <CellLabel>Stock</CellLabel>
                {cellInput(v.id, row, "stock", f, bad, { numeric: true, stockLow: lowStock })}
              </label>
              <div className="flex items-center gap-2 lg:justify-center">
                <Switch checked={f.isActive} onChange={(val) => setField(v.id, "isActive", val)} label={`${v.title ?? v.sku} actif`} />
                <span className="text-xs font-medium lg:hidden">Actif</span>
              </div>
              <div className="flex items-center gap-2 lg:justify-center">
                <Switch checked={f.allowPreorder} onChange={(val) => setField(v.id, "allowPreorder", val)} label={`${v.title ?? v.sku} précommande`} />
                <span className="text-xs font-medium lg:hidden">Précommande</span>
              </div>
              <button
                type="button"
                onClick={() => remove(v)}
                disabled={pending}
                aria-label={`Supprimer ${v.title ?? v.sku}`}
                className="hidden h-8 w-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-red-50 hover:text-danger lg:flex"
              >
                <Trash2 size={15} />
              </button>
            </div>
          );
        })}
      </div>

      <p className="mt-3 text-[11px] text-muted">
        Astuce : <kbd className="rounded bg-bone px-1">Entrée</kbd> descend à la ligne suivante, <kbd className="rounded bg-bone px-1">Maj + Entrée</kbd> remonte. Rien n&apos;est enregistré tant que tu ne cliques pas sur « Tout enregistrer ».
      </p>

      {/* Barre d'enregistrement : visible dès qu'il y a une modification */}
      {(dirty || status) && (
        <div className="sticky bottom-4 z-20 mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-black/10 bg-white/95 px-4 py-3 shadow-[0_12px_32px_-8px_rgba(0,0,0,0.25)] backdrop-blur">
          <p aria-live="polite" className="text-sm">
            {status?.kind === "error" ? (
              <span className="font-medium text-danger">{status.text}</span>
            ) : dirty ? (
              <span className="font-medium">
                {dirtyIds.length} variante{dirtyIds.length > 1 ? "s" : ""} modifiée{dirtyIds.length > 1 ? "s" : ""}
                {hasInvalid && <span className="ml-2 text-danger">· corrige les champs en rouge</span>}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
                <Check size={15} strokeWidth={3} /> {status?.text}
              </span>
            )}
          </p>
          {dirty && (
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="subtle"
                size="sm"
                disabled={pending}
                onClick={() => {
                  setEdits({});
                  setStatus(null);
                }}
              >
                Annuler
              </Button>
              <Button type="button" onClick={save} disabled={pending || hasInvalid}>
                {pending ? "Enregistrement…" : `Tout enregistrer (${dirtyIds.length})`}
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
