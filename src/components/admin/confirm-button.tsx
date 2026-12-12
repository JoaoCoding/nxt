"use client";

import { cn } from "@/lib/utils";

/** Bouton de soumission qui demande confirmation avant d'envoyer le formulaire. */
export function ConfirmButton({
  message,
  className,
  children,
  ...props
}: { message: string } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="submit"
      className={cn("nxt-focus", className)}
      onClick={(e) => {
        if (!window.confirm(message)) e.preventDefault();
      }}
      {...props}
    >
      {children}
    </button>
  );
}
