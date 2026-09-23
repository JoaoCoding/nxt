"use client";

import { createContext, useContext, useMemo, useState } from "react";
import type { ProductOption, ProductVariant } from "@/modules/catalog/types";

type VariantSelectionValue = {
  selection: Record<string, string>;
  setSelection: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  selectedVariant: ProductVariant | undefined;
};

const VariantSelectionContext = createContext<VariantSelectionValue | null>(null);

export function useVariantSelection() {
  const ctx = useContext(VariantSelectionContext);
  if (!ctx) throw new Error("useVariantSelection must be used within a VariantSelectionProvider");
  return ctx;
}

/**
 * État partagé entre la galerie et le formulaire d'achat : les deux sont des
 * enfants séparés de <SplitPanes> (colonnes indépendantes), donc c'est ce
 * contexte — pas les props — qui permet à la galerie de changer de photo
 * quand le client choisit une autre variante.
 */
export function VariantSelectionProvider({
  options,
  variants,
  children,
}: {
  options: ProductOption[];
  variants: ProductVariant[];
  children: React.ReactNode;
}) {
  const [selection, setSelection] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    for (const option of options) {
      const firstAvailable = option.values.find((v) =>
        variants.some((variant) => variant.optionValueIds.includes(v.id) && variant.availableStock > 0)
      );
      initial[option.id] = (firstAvailable ?? option.values[0])?.id;
    }
    return initial;
  });

  const selectedVariant = useMemo(() => {
    const ids = Object.values(selection);
    return variants.find((v) => ids.every((id) => v.optionValueIds.includes(id)));
  }, [selection, variants]);

  const value = useMemo(() => ({ selection, setSelection, selectedVariant }), [selection, selectedVariant]);

  return <VariantSelectionContext.Provider value={value}>{children}</VariantSelectionContext.Provider>;
}
