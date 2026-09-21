import { cva, type VariantProps } from "class-variance-authority";
import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * Boutons rectangulaires en capitales, sans rayon — registre "classique"
 * noir/blanc des références. `inverse` est la déclinaison à utiliser sur
 * fond noir.
 */
export const buttonVariants = cva(
  "nxt-focus inline-flex items-center justify-center gap-2 whitespace-nowrap font-semibold uppercase tracking-[0.12em] transition-colors duration-150 disabled:pointer-events-none disabled:opacity-40",
  {
    variants: {
      variant: {
        primary: "bg-ink text-paper hover:bg-ink-soft",
        inverse: "bg-paper text-ink hover:bg-mist",
        outline: "border border-ink text-ink hover:bg-ink hover:text-paper",
        outlineInverse: "border border-paper/50 text-paper hover:bg-paper hover:text-ink",
        ghost: "text-ink underline underline-offset-4 hover:text-muted",
        subtle: "bg-bone text-ink hover:bg-mist",
        danger: "bg-danger text-paper hover:brightness-110",
      },
      size: {
        sm: "h-9 px-4 text-[11px]",
        md: "h-11 px-6 text-xs",
        lg: "h-14 px-10 text-xs",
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
