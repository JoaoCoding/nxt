import { cn } from "@/lib/utils";

export function Input({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "nxt-focus h-11 w-full rounded-lg border border-line bg-paper px-4 text-sm text-ink placeholder:text-muted transition-colors focus-visible:border-ink",
        className
      )}
      {...props}
    />
  );
}

export function Label({ className, ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return <label className={cn("mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted", className)} {...props} />;
}

export function Select({ className, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        "nxt-focus h-11 w-full rounded-lg border border-line bg-paper px-4 text-sm text-ink transition-colors focus-visible:border-ink",
        className
      )}
      {...props}
    />
  );
}

export function Textarea({ className, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        "nxt-focus w-full rounded-lg border border-line bg-paper px-4 py-3 text-sm text-ink placeholder:text-muted transition-colors focus-visible:border-ink",
        className
      )}
      {...props}
    />
  );
}
