import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/** Bloc de page admin : pastille d'icône, titre, aide courte et zone d'action à droite. */
export function SectionCard({
  id,
  icon: Icon,
  title,
  description,
  action,
  children,
  className,
}: {
  id?: string;
  icon?: LucideIcon;
  title: string;
  description?: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section id={id} className={cn("admin-card scroll-mt-24 p-5 md:p-6", className)}>
      <div className="mb-5 flex flex-wrap items-start gap-x-3 gap-y-3">
        {Icon && (
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-bone">
            <Icon size={17} strokeWidth={1.75} />
          </span>
        )}
        <div className="min-w-[12rem] flex-1">
          <h2 className="admin-num text-lg font-bold leading-tight">{title}</h2>
          {description && <p className="mt-1 text-xs leading-relaxed text-muted">{description}</p>}
        </div>
        {action && <div className="ml-12 sm:ml-0">{action}</div>}
      </div>
      {children}
    </section>
  );
}
