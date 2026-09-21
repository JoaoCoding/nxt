import { cn } from "@/lib/utils";

export function Input({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "nxt-focus h-11 w-full border border-line bg-paper px-3 text-sm text-ink placeholder:text-muted transition-colors focus-visible:border-ink",
        className
      )}
      {...props}
    />
  );
}

export function Label({ className, ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return <label className={cn("nxt-label mb-1.5 block text-muted", className)} {...props} />;
}

export function Select({ className, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        "nxt-focus h-11 w-full border border-line bg-paper px-3 text-sm text-ink transition-colors focus-visible:border-ink",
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
        "nxt-focus w-full border border-line bg-paper px-3 py-3 text-sm text-ink placeholder:text-muted transition-colors focus-visible:border-ink",
        className
      )}
      {...props}
    />
  );
}
