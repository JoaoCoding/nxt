import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * Titre de section discret, en casse normale, avec une ligne de sous-titre
 * grise — le registre d'ESN (« Nos meilleures ventes » / « Particulièrement
 * appréciés »), pas un titre de campagne géant.
 */
export function SectionHeading({
  title,
  description,
  href,
  hrefLabel,
  className,
}: {
  title: string;
  description?: string;
  href?: string;
  hrefLabel?: string;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap items-end justify-between gap-3", className)}>
      <div>
        <h2 className="nxt-display text-xl md:text-2xl">{title}</h2>
        {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      </div>
      {href && (
        <Link href={href} className="text-sm font-semibold underline underline-offset-4 hover:text-muted">
          {hrefLabel ?? "Voir tout"}
        </Link>
      )}
    </div>
  );
}
