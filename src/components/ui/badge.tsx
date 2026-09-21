import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva("inline-flex items-center gap-1.5 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em]", {
  variants: {
    variant: {
      ink: "bg-ink text-paper",
      inverse: "bg-paper text-ink",
      outline: "border border-ink/25 text-ink",
      subtle: "bg-bone text-muted",
      danger: "bg-danger/10 text-danger",
      success: "bg-success/10 text-success",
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
