"use client";

import Image from "next/image";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { adminSignInAction, type AdminAuthState } from "@/modules/admin/auth";

const initialState: AdminAuthState = { error: null };

export default function AdminLoginPage() {
  const [state, formAction, pending] = useActionState(adminSignInAction, initialState);

  return (
    <div className="flex min-h-screen items-center justify-center bg-ink px-4">
      <form action={formAction} className="w-full max-w-sm bg-paper p-8">
        <div className="flex items-center gap-3">
          <Image src="/logo.png" alt="NXT" width={528} height={147} priority className="h-7 w-auto" />
          <span className="text-sm font-semibold uppercase tracking-[0.14em] text-muted">Admin</span>
        </div>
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
