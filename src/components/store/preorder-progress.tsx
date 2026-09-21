import { Countdown } from "./countdown";

export function PreorderProgress({
  name,
  reservedUnits,
  goalUnits,
  endsAt,
}: {
  name: string;
  reservedUnits: number;
  goalUnits: number;
  endsAt: string | null;
}) {
  const pct = Math.min(100, Math.round((reservedUnits / goalUnits) * 100));

  return (
    <div className="border border-line bg-ink p-5 text-paper">
      <div className="flex items-center justify-between text-sm font-semibold">
        <span>{name}</span>
        <span className="tabular-nums">
          {reservedUnits} / {goalUnits}
        </span>
      </div>
      <div className="mt-2 h-1 w-full overflow-hidden bg-paper/20">
        <div className="h-full bg-paper transition-all" style={{ width: `${pct}%` }} />
      </div>
      {endsAt && (
        <div className="mt-4">
          <Countdown target={endsAt} label="Fin de la précommande dans" />
        </div>
      )}
    </div>
  );
}
