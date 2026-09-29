"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { signUpAction, type AuthActionState } from "@/modules/customers/actions";

const initialState: AuthActionState = { error: null };

export function SignUpForm() {
  const [state, formAction, pending] = useActionState(signUpAction, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <h1 className="nxt-display text-2xl">Créer un compte</h1>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label htmlFor="firstName">Prénom</Label>
          <Input id="firstName" name="firstName" required />
        </div>
        <div>
          <Label htmlFor="lastName">Nom</Label>
          <Input id="lastName" name="lastName" required />
        </div>
      </div>
      <div>
        <Label htmlFor="email">Email</Label>
        <Input id="email" name="email" type="email" required />
      </div>
      <div>
        <Label htmlFor="password">Mot de passe</Label>
        <Input id="password" name="password" type="password" required minLength={8} />
      </div>
      {state.error && <p className="text-sm text-danger">{state.error}</p>}
      <Button type="submit" variant="primary" disabled={pending} className="mt-2 w-full">
        {pending ? "Création…" : "Créer mon compte"}
      </Button>
      <p className="text-center text-xs text-muted">
        <Link href="/pages/confidentialite" className="underline">
          Politique de confidentialité
        </Link>
      </p>
      <p className="text-center text-sm text-muted">
        Déjà un compte ?{" "}
        <Link href="/login" className="font-semibold text-ink underline">
          Se connecter
        </Link>
      </p>
    </form>
  );
}
