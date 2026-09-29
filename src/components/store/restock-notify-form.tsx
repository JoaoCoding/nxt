"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Mail } from "lucide-react";
import { subscribeRestockAction, type RestockState } from "@/modules/restock/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const initialState: RestockState = { error: null };

export function RestockNotifyForm({ variantId }: { variantId: string }) {
  const [state, formAction, pending] = useActionState(subscribeRestockAction, initialState);

  if (state.success) {
    return (
      <p className="mt-3 flex items-center gap-2 text-sm font-semibold text-ink">
        <Mail size={16} /> On vous préviendra par email dès le retour en stock.
      </p>
    );
  }

  return (
    <form action={formAction} className="mt-3">
      <input type="hidden" name="variantId" value={variantId} />
      <div className="flex gap-2">
        <Input type="email" name="email" placeholder="Votre email" required className="bg-paper" />
        <Button type="submit" variant="outline" disabled={pending} className="shrink-0">
          {pending ? "…" : "Me prévenir"}
        </Button>
      </div>
      {state.error && <p className="mt-1.5 text-xs text-danger">{state.error}</p>}
      <p className="mt-1.5 text-[11px] text-muted">
        Votre email sert uniquement à vous prévenir du retour en stock, puis il est supprimé.{" "}
        <Link href="/pages/confidentialite" className="underline">
          En savoir plus
        </Link>
      </p>
    </form>
  );
}
