"use client";

import { useEffect, useRef, useState, useActionState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { ChevronDown, Minus, Plus } from "lucide-react";
import { addToCartAction, type CartActionState } from "@/modules/cart/actions";
import { Button } from "@/components/ui/button";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";
import { LEGAL } from "@/lib/legal";
import { useCartUI } from "./cart-ui";
import { useVariantSelection } from "./variant-selection";
import type { ProductDetail } from "@/modules/catalog/types";

const initialState: CartActionState = { error: null };
const FORM_ID = "pdp-add-to-cart";
/** En dessous, on affiche le stock restant : une vraie information, pas un artifice. */
const LOW_STOCK = 5;

type ParsedAmount = { qty: number; unit: "g" | "ml" | "count" };

/** Lit une quantité dans le texte d'une valeur d'option (« 500g », « 1Kg », « 30 gélules »…). */
function parseAmount(text: string): ParsedAmount | null {
  const match = text.trim().match(/^(\d+(?:[.,]\d+)?)\s*(kg|g|l|ml|cl)?/i);
  if (!match) return null;
  const qty = parseFloat(match[1].replace(",", "."));
  if (!Number.isFinite(qty) || qty <= 0) return null;
  const unit = (match[2] ?? "").toLowerCase();
  if (unit === "kg") return { qty: qty * 1000, unit: "g" };
  if (unit === "g") return { qty, unit: "g" };
  if (unit === "l") return { qty: qty * 1000, unit: "ml" };
  if (unit === "ml") return { qty, unit: "ml" };
  if (unit === "cl") return { qty: qty * 10, unit: "ml" };
  return { qty, unit: "count" };
}

/**
 * Économie au gramme/millilitre/unité d'une valeur par rapport à la plus
 * petite quantité du même groupe (1 kg moins cher au gramme que 500 g, par
 * exemple). Calculé depuis le texte de l'option et le prix réel des variantes
 * — aucun badge si les valeurs ne s'y prêtent pas.
 */
function computeSavings(pricesById: Record<string, number>, parsedById: Record<string, ParsedAmount>) {
  const ids = Object.keys(pricesById).filter((id) => parsedById[id]);
  if (ids.length < 2) return {} as Record<string, number>;
  const unit = parsedById[ids[0]].unit;
  if (!ids.every((id) => parsedById[id].unit === unit)) return {} as Record<string, number>;

  const unitPrices = ids.map((id) => ({ id, qty: parsedById[id].qty, unitPrice: pricesById[id] / parsedById[id].qty }));
  const reference = unitPrices.reduce((min, cur) => (cur.qty < min.qty ? cur : min), unitPrices[0]);

  const savings: Record<string, number> = {};
  for (const entry of unitPrices) {
    if (entry.id === reference.id) continue;
    const pct = Math.round((1 - entry.unitPrice / reference.unitPrice) * 100);
    if (pct > 0) savings[entry.id] = pct;
  }
  return savings;
}

export function AddToCartForm({ product, shippingNote }: { product: ProductDetail; shippingNote: string }) {
  // Partagé avec la galerie (cf. VariantSelectionProvider) : changer de
  // variante ici doit aussi changer les photos affichées à gauche.
  const { selection, setSelection, selectedVariant } = useVariantSelection();
  const [quantity, setQuantity] = useState(1);
  const [state, formAction, pending] = useActionState(addToCartAction, initialState);
  const cartUI = useCartUI();

  // Ouvre le panneau dès que l'ajout a réussi : c'est le moment où le client
  // est le plus réceptif à une suggestion ou au seuil de livraison offerte.
  // On dépend de l'objet d'état, pas du booléen : deux ajouts successifs
  // renvoient tous deux success=true, et le panneau doit se rouvrir à chaque fois.
  useEffect(() => {
    if (state.success) cartUI.open();
  }, [state, cartUI]);

  // Barre d'achat collante : visible dès que le bouton principal sort de l'écran.
  const ctaRef = useRef<HTMLDivElement>(null);
  const [ctaHidden, setCtaHidden] = useState(false);
  useEffect(() => {
    const node = ctaRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) =>
      setCtaHidden(!entry.isIntersecting && entry.boundingClientRect.top < 0)
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // Pour tester une valeur candidate (option pas encore choisie) sans
  // toucher à la sélection validée, partagée avec la galerie.
  const findVariant = (sel: Record<string, string>) => {
    const ids = Object.values(sel);
    return product.variants.find((v) => ids.every((id) => v.optionValueIds.includes(id)));
  };

  const isOutOfStock = !selectedVariant || (selectedVariant.availableStock <= 0 && !selectedVariant.allowPreorder);
  // Variante sans prix : fiche incomplète. Le serveur refuse déjà l'ajout —
  // autant ne pas proposer le bouton ni annoncer un montant.
  const isUnpriced = !selectedVariant || selectedVariant.priceCents <= 0;
  const canBuy = !isUnpriced && !isOutOfStock;
  const isPreorder = canBuy && selectedVariant!.availableStock <= 0;

  const price = selectedVariant?.priceCents ?? 0;
  const compareAt = selectedVariant?.compareAtPriceCents ?? null;
  const onSale = !isUnpriced && compareAt !== null && compareAt > price;
  const savingPct = onSale ? Math.round(((compareAt! - price) / compareAt!) * 100) : 0;

  // Les prix ne s'affichent sur les tuiles que s'ils diffèrent (ex. 300 g / 1 kg).
  const pricesDiffer = new Set(product.variants.map((v) => v.priceCents)).size > 1;

  const ctaLabel = pending
    ? "Ajout en cours…"
    : !canBuy
      ? "Indisponible"
      : isPreorder
        ? "Précommander"
        : "Ajouter au panier";

  const stock = selectedVariant?.availableStock ?? 0;

  return (
    <form id={FORM_ID} action={formAction} className="flex flex-col gap-6">
      <input type="hidden" name="variantId" value={selectedVariant?.id ?? ""} />
      <input type="hidden" name="quantity" value={quantity} />

      {/* Prix de la variante choisie */}
      <div>
        {onSale && (
          <span className="mb-3 inline-flex items-center rounded-full bg-ink px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-paper">
            -{savingPct} % · {formatMoney(compareAt! - price)} d&apos;économie
          </span>
        )}
        {isUnpriced ? (
          <p className="text-3xl font-bold text-muted">Indisponible</p>
        ) : (
          <div className="flex items-baseline gap-3">
            <span className="text-4xl font-extrabold tracking-tight md:text-[2.75rem]">{formatMoney(price)}</span>
            {onSale && <span className="text-lg text-muted line-through">{formatMoney(compareAt!)}</span>}
          </div>
        )}
        {!isUnpriced && (
          <p className="mt-1 text-xs text-muted">
            {LEGAL.vat === "assujetti" ? "TVA incluse · " : ""}
            {shippingNote}
          </p>
        )}
      </div>

      {product.options.map((option) => {
        // Un parfum/goût n'a pas de logique de prix ou d'économie à montrer,
        // et reste toujours replié derrière un clic — même avec peu de choix,
        // pas besoin de voir défiler toutes les saveurs sur la fiche.
        const isFlavor = /parfum|go[uû]t|flavor|saveur/i.test(option.name);
        // Beaucoup de valeurs (parfums…) : une vraie liste déroulante native
        // plutôt qu'un mur de pastilles.
        const useDropdown = isFlavor || option.values.length > 6;

        // Économie au gramme/à l'unité (ex. 1 kg moins cher que 2×500 g),
        // affichée en badge sur les tuiles de quantité/format uniquement.
        const pricesById: Record<string, number> = {};
        const parsedById: Record<string, ParsedAmount> = {};
        if (!useDropdown) {
          for (const value of option.values) {
            const variant = findVariant({ ...selection, [option.id]: value.id });
            if (variant && variant.priceCents > 0) {
              pricesById[value.id] = variant.priceCents;
              const parsed = parseAmount(value.value);
              if (parsed) parsedById[value.id] = parsed;
            }
          }
        }
        const savings = computeSavings(pricesById, parsedById);

        if (useDropdown) {
          return (
            <div key={option.id}>
              <label className="mb-2.5 block text-sm font-semibold" htmlFor={`option-${option.id}`}>
                {option.name}
              </label>
              <div className="relative">
                <select
                  id={`option-${option.id}`}
                  value={selection[option.id]}
                  onChange={(e) => setSelection((prev) => ({ ...prev, [option.id]: e.target.value }))}
                  className="nxt-focus w-full appearance-none rounded-2xl border border-line bg-paper px-5 py-5 pr-12 text-base font-semibold"
                >
                  {option.values.map((value) => {
                    const variant = findVariant({ ...selection, [option.id]: value.id });
                    const soldOut = !variant || (variant.availableStock <= 0 && !variant.allowPreorder) || variant.priceCents <= 0;
                    return (
                      <option key={value.id} value={value.id} disabled={!variant}>
                        {value.value}
                        {soldOut ? " (épuisé)" : ""}
                      </option>
                    );
                  })}
                </select>
                <ChevronDown size={20} className="pointer-events-none absolute right-5 top-1/2 -translate-y-1/2 text-muted" />
              </div>
            </div>
          );
        }

        return (
          <fieldset key={option.id}>
            <legend className="sr-only">{option.name}</legend>
            <div className="flex flex-wrap gap-3">
              {option.values.map((value) => {
                const isSelected = selection[option.id] === value.id;
                const variant = findVariant({ ...selection, [option.id]: value.id });
                const soldOut = !variant || (variant.availableStock <= 0 && !variant.allowPreorder) || variant.priceCents <= 0;
                return (
                  <button
                    key={value.id}
                    type="button"
                    disabled={!variant}
                    onClick={() => setSelection((prev) => ({ ...prev, [option.id]: value.id }))}
                    className={cn(
                      "nxt-focus relative min-w-[104px] rounded-2xl border px-6 py-5 text-left text-base font-bold transition",
                      isSelected ? "border-ink bg-paper ring-1 ring-ink" : "border-line hover:border-ink",
                      soldOut && "text-muted line-through decoration-muted/60",
                      !variant && "cursor-not-allowed opacity-30"
                    )}
                  >
                    {savings[value.id] && (
                      <span className="absolute -top-2.5 right-3 rounded-full bg-ink px-2 py-0.5 text-[10px] font-bold text-paper">
                        -{savings[value.id]}%
                      </span>
                    )}
                    <span className="block">{value.value}</span>
                    {pricesDiffer && variant && variant.priceCents > 0 && (
                      <span className="mt-1 block text-sm font-normal text-muted no-underline">
                        {formatMoney(variant.priceCents)}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </fieldset>
        );
      })}

      {/* Disponibilité */}
      {!isUnpriced && selectedVariant && (
        <p className="flex items-center gap-2 text-sm font-medium">
          <span
            className={cn(
              "h-2 w-2 rounded-full",
              stock > LOW_STOCK ? "bg-ink" : stock > 0 ? "animate-pulse bg-ink" : isPreorder ? "bg-ink" : "bg-muted"
            )}
          />
          {stock > LOW_STOCK
            ? "En stock"
            : stock > 0
              ? `Plus que ${stock} en stock`
              : isPreorder
                ? "Disponible en précommande"
                : "Épuisé"}
        </p>
      )}

      <div ref={ctaRef} className="flex items-stretch gap-3">
        {canBuy && (
          <div className="flex h-14 shrink-0 items-center rounded-full border border-line">
            <button
              type="button"
              aria-label="Diminuer la quantité"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              className="nxt-focus flex h-full w-14 items-center justify-center rounded-l-full hover:bg-bone"
            >
              <Minus size={19} />
            </button>
            <span className="w-9 text-center text-base font-bold tabular-nums">{quantity}</span>
            <button
              type="button"
              aria-label="Augmenter la quantité"
              onClick={() => setQuantity((q) => Math.min(99, q + 1))}
              className="nxt-focus flex h-full w-14 items-center justify-center rounded-r-full hover:bg-bone"
            >
              <Plus size={19} />
            </button>
          </div>
        )}
        <Button
          type="submit"
          size="lg"
          variant={canBuy ? "accent" : "subtle"}
          disabled={!canBuy || pending}
          className="h-14 flex-1 text-[13px]"
        >
          {ctaLabel}
        </Button>
      </div>

      {state.error && <p className="-mt-3 text-sm text-danger">{state.error}</p>}

      {canBuy && (
        <StickyBar
          visible={ctaHidden}
          name={product.name}
          imageUrl={
            (
              product.images.find((i) => i.url && selectedVariant && i.variantId === selectedVariant.id) ??
              product.images.find((i) => i.url && !i.variantId) ??
              product.images[0]
            )?.url
          }
          variantLabel={selectedVariant?.title ?? null}
          price={price}
          label={ctaLabel}
          pending={pending}
        />
      )}
    </form>
  );
}

const noopSubscribe = () => () => {};

function StickyBar({
  visible,
  name,
  imageUrl,
  variantLabel,
  price,
  label,
  pending,
}: {
  visible: boolean;
  name: string;
  imageUrl?: string;
  variantLabel: string | null;
  price: number;
  label: string;
  pending: boolean;
}) {
  // Rendu dans <body> : un ancêtre transformé ou collant ne doit pas
  // capturer le `position: fixed`. Le bouton reste rattaché au formulaire via
  // l'attribut `form`.
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);
  if (!mounted) return null;
  return createPortal(
    <div
      aria-hidden={!visible}
      className={cn(
        "fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper/95 backdrop-blur transition-transform duration-300",
        visible ? "translate-y-0" : "pointer-events-none translate-y-full"
      )}
    >
      <div className="nxt-container flex items-center gap-4 py-3">
        {imageUrl && (
          <div className="relative hidden h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-bone sm:block">
            <Image src={imageUrl} alt="" fill sizes="48px" className="object-cover" />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{name}</p>
          <p className="truncate text-xs text-muted">
            {variantLabel ? `${variantLabel} · ` : ""}
            <span className="font-semibold text-ink">{formatMoney(price)}</span>
          </p>
        </div>
        <Button
          type="submit"
          form={FORM_ID}
          variant="accent"
          disabled={pending}
          tabIndex={visible ? 0 : -1}
          className="shrink-0"
        >
          {label}
        </Button>
      </div>
    </div>,
    document.body
  );
}
