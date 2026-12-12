"use client";

import { cn } from "@/lib/utils";

/** Liste déroulante qui envoie son formulaire dès qu'on change la valeur (plus de bouton « OK »). */
export function AutoSubmitSelect({ className, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn("nxt-focus h-9 w-full rounded-lg border border-line bg-paper px-2.5 text-xs", className)}
      onChange={(e) => e.currentTarget.form?.requestSubmit()}
      {...props}
    />
  );
}
