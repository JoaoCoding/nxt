"use client";

import { useRef, useState } from "react";
import { formatMoney } from "@/lib/money";

type Point = { date: string; revenueCents: number; orders: number };

const W = 800;
const H = 260;
const PAD_TOP = 24;

/** Courbe "lissée" sans dépassement : tangentes horizontales aux points. */
function smoothPath(pts: readonly (readonly [number, number])[]) {
  return pts.reduce((acc, [x, y], i) => {
    if (i === 0) return `M${x.toFixed(1)},${y.toFixed(1)}`;
    const [px, py] = pts[i - 1];
    const mx = ((px + x) / 2).toFixed(1);
    return `${acc} C${mx},${py.toFixed(1)} ${mx},${y.toFixed(1)} ${x.toFixed(1)},${y.toFixed(1)}`;
  }, "");
}

export function RevenueChart({ data }: { data: Point[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<number | null>(null);

  const max = Math.max(...data.map((d) => d.revenueCents), 1);
  const step = W / Math.max(data.length - 1, 1);
  const pts = data.map((d, i) => [i * step, H - 6 - (d.revenueCents / max) * (H - PAD_TOP - 6)] as const);
  const line = smoothPath(pts);
  const area = `${line} L${W},${H} L0,${H} Z`;
  const hasSales = data.some((d) => d.revenueCents > 0);

  function onMove(e: React.PointerEvent) {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect) return;
    const frac = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    setActive(Math.round(frac * (data.length - 1)));
  }

  const fmt = (iso: string, opts: Intl.DateTimeFormatOptions) => new Date(iso).toLocaleDateString("fr-FR", opts);
  const a = active !== null ? data[active] : null;
  const ax = active !== null ? (pts[active][0] / W) * 100 : 0;
  const ay = active !== null ? (pts[active][1] / H) * 100 : 0;

  return (
    <div>
      <div
        ref={ref}
        className="relative h-56 w-full touch-pan-y select-none md:h-64"
        onPointerMove={onMove}
        onPointerLeave={() => setActive(null)}
        role="img"
        aria-label="Courbe du chiffre d'affaires par jour"
      >
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible">
          <defs>
            <linearGradient id="rev-fill" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="#f5c418" stopOpacity="0.38" />
              <stop offset="100%" stopColor="#f5c418" stopOpacity="0" />
            </linearGradient>
          </defs>
          {[0.2, 0.4, 0.6, 0.8].map((r) => (
            <line key={r} x1="0" x2={W} y1={H * r} y2={H * r} stroke="white" strokeOpacity="0.07" strokeDasharray="2 6" vectorEffect="non-scaling-stroke" />
          ))}
          {hasSales && <path d={area} fill="url(#rev-fill)" />}
          <path d={line} fill="none" stroke="#f5c418" strokeWidth="2.5" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </svg>

        {a && (
          <>
            <div className="pointer-events-none absolute inset-y-0 w-px bg-white/25" style={{ left: `${ax}%` }} />
            <div
              className="pointer-events-none absolute h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-[#0b0b0b] bg-accent shadow-[0_0_0_4px_rgba(245,196,24,0.25)]"
              style={{ left: `${ax}%`, top: `${ay}%` }}
            />
            <div
              className="pointer-events-none absolute top-0 z-10 w-max rounded-xl border border-white/10 bg-white px-3 py-2 text-ink shadow-xl"
              style={{
                left: `${ax}%`,
                transform: `translateX(${ax < 15 ? "0%" : ax > 85 ? "-100%" : "-50%"})`,
              }}
            >
              <p className="text-[11px] font-medium capitalize text-muted">{fmt(a.date, { weekday: "short", day: "numeric", month: "short" })}</p>
              <p className="admin-num text-base font-bold">{formatMoney(a.revenueCents)}</p>
              <p className="text-[11px] text-muted">{a.orders} commande{a.orders > 1 ? "s" : ""}</p>
            </div>
          </>
        )}

        {!hasSales && (
          <p className="absolute inset-0 flex items-center justify-center text-sm text-white/50">Aucune vente sur la période.</p>
        )}
      </div>
      <div className="mt-3 flex justify-between text-[11px] font-medium text-white/45">
        <span>{fmt(data[0].date, { day: "numeric", month: "short" })}</span>
        <span>{fmt(data[Math.floor(data.length / 2)].date, { day: "numeric", month: "short" })}</span>
        <span>Aujourd&apos;hui</span>
      </div>
    </div>
  );
}
