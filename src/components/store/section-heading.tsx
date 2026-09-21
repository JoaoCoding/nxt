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
    <div className={cn("flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5", className)}>
      <div>
        {eyebrow && <p className="nxt-label mb-2 text-muted">{eyebrow}</p>}
        <h2 className="nxt-display text-2xl md:text-4xl">{title}</h2>
        {description && <p className="mt-2 max-w-md text-sm text-muted">{description}</p>}
      </div>
      {href && (
        <Link href={href} className="nxt-label underline underline-offset-4 hover:text-muted">
          {hrefLabel ?? "Voir tout"}
        </Link>
      )}
    </div>
  );
}
