"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { adminSignInAction, type AdminAuthState } from "@/modules/admin/auth";

const initialState: AdminAuthState = { error: null };

export default function AdminLoginPage() {
  const [state, formAction, pending] = useActionState(adminSignInAction, initialState);

  return (
    <div className="flex min-h-screen items-center justify-center bg-ink px-4">
      <form action={formAction} className="w-full max-w-sm rounded-2xl bg-paper p-8">
        <span className="font-display text-2xl font-black">NXT Admin</span>
        <div className="mt-6 flex flex-col gap-4">
          <div>
            <Label htmlFor="email">Email</Label>
            <Input id="email" name="email" type="email" required />
          </div>
          <div>
            <Label htmlFor="password">Mot de passe</Label>
            <Input id="password" name="password" type="password" required />
          </div>
          {state.error && <p className="text-sm text-danger">{state.error}</p>}
          <Button type="submit" disabled={pending} className="mt-2 w-full">
            {pending ? "Connexion…" : "Se connecter"}
          </Button>
        </div>
      </form>
    </div>
  );
}
