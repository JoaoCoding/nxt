"use client";

import { useActionState } from "react";
import { applyDiscountAction, removeDiscountAction, type CartActionState } from "@/modules/cart/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const initialState: CartActionState = { error: null };

export function DiscountForm({ appliedCode, error }: { appliedCode: string | null; error: string | null }) {
  const [state, formAction, pending] = useActionState(applyDiscountAction, initialState);

  if (appliedCode && !error) {
    return (
      <div className="flex items-center justify-between rounded-lg border border-success/30 bg-success/5 px-4 py-3 text-sm">
        <span>
          Code <strong>{appliedCode}</strong> appliqué
        </span>
        <form action={removeDiscountAction}>
          <button type="submit" className="text-xs font-semibold uppercase text-muted hover:text-danger">
            Retirer
          </button>
        </form>
      </div>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-2">
      <div className="flex gap-2">
        <Input name="code" placeholder="Code promo" defaultValue={appliedCode ?? ""} />
        <Button type="submit" variant="outline" disabled={pending}>
          Appliquer
        </Button>
      </div>
      {(state.error || error) && <p className="text-xs text-danger">{state.error || error}</p>}
    </form>
  );
}
