import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

/** Puces arrondies posées sur l'image produit (ESN : « Best-seller », « DE RETOUR »). */
const badgeVariants = cva("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold", {
  variants: {
    variant: {
      ink: "bg-ink text-paper",
      inverse: "bg-paper text-ink shadow-sm",
      outline: "border border-ink/20 bg-paper/90 text-ink",
      subtle: "bg-bone text-muted",
      danger: "bg-danger/10 text-danger",
      success: "bg-success/10 text-success",
      accent: "bg-accent text-ink",
    },
  },
  defaultVariants: { variant: "subtle" },
});

export function Badge({
  className,
  variant,
  ...props
}: VariantProps<typeof badgeVariants> & React.HTMLAttributes<HTMLSpanElement>) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
