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
    <div className="admin-app relative flex min-h-screen items-center justify-center overflow-hidden bg-[#0b0b0b] px-4">
      <div className="pointer-events-none absolute -top-40 left-1/2 h-[28rem] w-[28rem] -translate-x-1/2 rounded-full bg-accent/20 blur-[120px]" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_40%,rgba(0,0,0,0.6))]" />

      <form
        action={formAction}
        className="animate-fade-up relative w-full max-w-sm rounded-3xl border border-white/10 bg-white p-8 shadow-[0_40px_80px_-20px_rgba(0,0,0,0.8)]"
      >
        <div className="flex items-center gap-3">
          <Image src="/logo.png" alt="NXT" width={528} height={147} priority className="h-6 w-auto" />
          <span className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-ink">Admin</span>
        </div>
        <h1 className="mt-6 text-2xl font-extrabold tracking-tight">Content de te revoir</h1>
        <p className="mt-1 text-sm text-muted">Connecte-toi pour piloter la boutique.</p>

        <div className="mt-6 flex flex-col gap-4">
          <div>
            <Label htmlFor="email">Email</Label>
            <Input id="email" name="email" type="email" autoComplete="email" required />
          </div>
          <div>
            <Label htmlFor="password">Mot de passe</Label>
            <Input id="password" name="password" type="password" autoComplete="current-password" required />
          </div>
          {state.error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-danger">{state.error}</p>}
          <Button type="submit" disabled={pending} className="mt-2 w-full">
            {pending ? "Connexion…" : "Se connecter"}
          </Button>
        </div>
      </form>
    </div>
  );
}
