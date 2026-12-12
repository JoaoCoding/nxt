import { formatMoney } from "@/lib/money";
import type { DailyPoint } from "@/modules/admin/dashboard/queries";

/** Courbe SVG simple (server component, sans dépendance). */
export function RevenueChart({ data }: { data: DailyPoint[] }) {
  const W = 600;
  const H = 160;
  const max = Math.max(...data.map((d) => d.revenueCents), 1);
  const step = W / Math.max(data.length - 1, 1);
  const pts = data.map((d, i) => [i * step, H - (d.revenueCents / max) * (H - 12) - 4] as const);
  const line = pts.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const area = `${line} L${W},${H} L0,${H} Z`;
  const total = data.reduce((s, d) => s + d.revenueCents, 0);

  if (total === 0) {
    return <p className="flex h-40 items-center justify-center text-sm text-muted">Aucune vente sur la période.</p>;
  }

  return (
    <div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        className="h-40 w-full"
        role="img"
        aria-label={`Chiffre d'affaires par jour sur 30 jours, total ${formatMoney(total)}`}
      >
        {[0.25, 0.5, 0.75].map((r) => (
          <line key={r} x1="0" x2={W} y1={H * r} y2={H * r} stroke="var(--nxt-line)" strokeDasharray="3 4" vectorEffect="non-scaling-stroke" />
        ))}
        <path d={area} fill="var(--nxt-ink)" opacity="0.06" />
        <path d={line} fill="none" stroke="var(--nxt-ink)" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
      </svg>
      <div className="mt-2 flex justify-between text-[11px] text-muted">
        <span>{new Date(data[0].date).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}</span>
        <span>Pic : {formatMoney(max)}</span>
        <span>Aujourd&apos;hui</span>
      </div>
    </div>
  );
}
