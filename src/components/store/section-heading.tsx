import Link from "next/link";
import { cn } from "@/lib/utils";

export function SectionHeading({
  eyebrow,
  title,
  description,
  href,
  hrefLabel,
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  href?: string;
  hrefLabel?: string;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap items-end justify-between gap-4", className)}>
      <div>
        {eyebrow && <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-muted">{eyebrow}</p>}
        <h2 className="font-display text-3xl font-black tracking-tight md:text-4xl">{title}</h2>
        {description && <p className="mt-2 max-w-md text-sm text-muted">{description}</p>}
      </div>
      {href && (
        <Link href={href} className="text-sm font-semibold uppercase tracking-wide underline underline-offset-4 hover:text-volt-ink">
          {hrefLabel ?? "Voir tout"}
        </Link>
      )}
    </div>
  );
}
