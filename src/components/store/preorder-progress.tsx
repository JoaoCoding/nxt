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
    <div className="rounded-xl border border-line bg-bone p-4">
      <div className="flex items-center justify-between text-sm font-semibold">
        <span>{name}</span>
        <span>
          {reservedUnits} / {goalUnits}
        </span>
      </div>
      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-mist">
        <div className="h-full rounded-full bg-volt transition-all" style={{ width: `${pct}%` }} />
      </div>
      {endsAt && (
        <p className="mt-2 text-xs text-muted">
          Fin de la précommande : {new Date(endsAt).toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}
        </p>
      )}
    </div>
  );
}
