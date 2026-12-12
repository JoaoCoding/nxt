import { cn } from "@/lib/utils";

const ORDER_STATUS: Record<string, { label: string; className: string }> = {
  pending: { label: "En attente", className: "bg-neutral-100 text-neutral-600" },
  paid: { label: "Payée", className: "bg-emerald-50 text-emerald-700" },
  processing: { label: "En préparation", className: "bg-amber-50 text-amber-700" },
  shipped: { label: "Expédiée", className: "bg-sky-50 text-sky-700" },
  delivered: { label: "Livrée", className: "bg-neutral-900 text-white" },
  cancelled: { label: "Annulée", className: "bg-red-50 text-red-700" },
  refunded: { label: "Remboursée", className: "bg-red-50 text-red-700" },
  partially_refunded: { label: "Remb. partiel", className: "bg-red-50 text-red-700" },
};

/** Statut de commande lisible (libellé français + couleur) — source unique pour l'admin. */
export function OrderStatusBadge({ status, className }: { status: string; className?: string }) {
  const s = ORDER_STATUS[status] ?? { label: status, className: "bg-neutral-100 text-neutral-600" };
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold", s.className, className)}>
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
      {s.label}
    </span>
  );
}
