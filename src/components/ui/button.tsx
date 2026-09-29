import { cva, type VariantProps } from "class-variance-authority";
import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * Boutons pilule, comme les CTA des références (ESN : « ACHETER », « ESSAYE »).
 * `inverse` est la déclinaison blanche à poser sur une photo ou un fond noir.
 */
export const buttonVariants = cva(
  "nxt-focus inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full font-semibold uppercase tracking-[0.1em] transition-colors duration-150 disabled:pointer-events-none disabled:opacity-40",
  {
    variants: {
      variant: {
        primary: "bg-ink text-paper hover:bg-ink-soft",
        inverse: "bg-paper text-ink hover:bg-mist",
        outline: "border border-ink text-ink hover:bg-ink hover:text-paper",
        outlineInverse: "border border-paper/60 text-paper hover:bg-paper hover:text-ink",
        ghost: "text-ink underline underline-offset-4 hover:text-muted",
        subtle: "bg-bone text-ink hover:bg-mist",
        danger: "bg-danger text-paper hover:brightness-110",
        accent: "bg-accent text-ink hover:brightness-95",
      },
      size: {
        sm: "h-9 px-4 text-[11px]",
        md: "h-11 px-6 text-xs",
        lg: "h-13 px-8 text-xs",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  }
);

type ButtonBaseProps = VariantProps<typeof buttonVariants> & { className?: string };

export function Button({
  className,
  variant,
  size,
  ...props
}: ButtonBaseProps & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}

export function ButtonLink({
  className,
  variant,
  size,
  href,
  ...props
}: ButtonBaseProps & React.ComponentProps<typeof Link>) {
  return <Link href={href} className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}
