import { cookies } from "next/headers";
import { ExternalLink, Eye, Gauge, MousePointerClick, Power, Shirt, Tag, Users } from "lucide-react";
import { AdminPageHeader } from "@/components/admin/page-header";
import { SectionCard } from "@/components/admin/section-card";
import { Toggle } from "@/components/admin/toggle";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { requirePermission } from "@/lib/auth/rbac";
import { isoToParisLocal, PRELAUNCH_PREVIEW_COOKIE } from "@/lib/prelaunch";
import { getPrelaunchStats } from "@/modules/prelaunch/service";
import { getPrelaunchConfig, upcomingOpening } from "@/modules/prelaunch/settings";
import {
  startStorePreviewAction,
  stopStorePreviewAction,
  updatePrelaunchSettingsAction,
} from "@/modules/prelaunch/admin-actions";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

const dateFmt = new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" });

export default async function AdminPrelaunchPage() {
  await requirePermission("promotions:read");
  const stats = await getPrelaunchStats();
  const config = await getPrelaunchConfig({ fresh: true });
  const active = config.enabled;
  const opensAt = upcomingOpening(config);
  const previewing = Boolean(config.previewToken) && (await cookies()).get(PRELAUNCH_PREVIEW_COOKIE)?.value === config.previewToken;
  const maxDay = Math.max(...stats.perDay.map((d) => d.count), 1);
  const answerRate = stats.total ? Math.round((stats.answered / stats.total) * 100) : 0;

  return (
    <div>
      <AdminPageHeader
        title="Pré-ouverture"
        description="Inscriptions et réponses de la page « Bientôt » : de quoi prendre la température avant le lancement."
        actions={
          <span
            className={cn(
              "inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold",
              active ? "bg-ink text-paper" : "bg-bone text-muted"
            )}
          >
            <span className={cn("h-2 w-2 rounded-full", active ? "bg-accent" : "bg-muted")} />
            {active ? "Pré-ouverture active" : "Boutique ouverte"}
          </span>
        }
      />

      <SectionCard
        icon={Power}
        title="Page de pré-ouverture"
        description="Activée : les visiteurs arrivent sur la page « Bientôt » au lieu de la boutique (l'admin reste accessible). Désactivée : la boutique est en ligne. Prend effet en quelques secondes."
        className="mb-6"
      >
        <form action={updatePrelaunchSettingsAction} className="space-y-5">
          <Toggle
            name="enabled"
            label="Activer la pré-ouverture"
            hint="Les visiteurs voient la page « Bientôt »."
            defaultChecked={active}
          />
          <div className="max-w-xs">
            <Label htmlFor="opensAt">Date d&apos;ouverture (facultatif, heure de Paris)</Label>
            <Input id="opensAt" name="opensAt" type="datetime-local" defaultValue={isoToParisLocal(config.opensAt)} />
            <p className="mt-1 text-xs text-muted">Affiche la date et un compte à rebours. Vide : « Le premier drop arrive ».</p>
          </div>
          <Button type="submit">Enregistrer</Button>
        </form>

        <div className="mt-6 flex flex-wrap gap-2 border-t border-line pt-5">
          <a
            href="/bientot"
            target="_blank"
            rel="noreferrer"
            className="nxt-focus inline-flex h-9 items-center gap-2 rounded-full bg-bone px-4 text-[13px] font-semibold hover:bg-mist"
          >
            <ExternalLink size={14} /> Voir la page « Bientôt »
          </a>
          {active &&
            (previewing ? (
              <form action={stopStorePreviewAction}>
                <button className="nxt-focus inline-flex h-9 items-center gap-2 rounded-full bg-bone px-4 text-[13px] font-semibold hover:bg-mist">
                  <Eye size={14} /> Quitter l&apos;aperçu de la boutique
                </button>
              </form>
            ) : (
              <form action={startStorePreviewAction}>
                <button className="nxt-focus inline-flex h-9 items-center gap-2 rounded-full bg-bone px-4 text-[13px] font-semibold hover:bg-mist">
                  <Eye size={14} /> Voir la boutique quand même (moi seul)
                </button>
              </form>
            ))}
        </div>
      </SectionCard>

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Inscrits" value={stats.total} />
        <Kpi label="Ces 7 derniers jours" value={stats.last7Days} />
        <Kpi label="Ont répondu au sondage" value={`${answerRate} %`} hint={`${stats.answered} réponses`} />
        <Kpi label="Ouverture" value={opensAt ? dateFmt.format(new Date(opensAt)) : "Non fixée"} hint={opensAt ? undefined : "À régler ci-dessus"} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <SectionCard icon={Gauge} title="Inscriptions par jour" description="30 derniers jours. Un pic = un post ou une story qui a marché." className="lg:col-span-2">
          <div className="flex h-36 items-end gap-[3px]" role="img" aria-label="Inscriptions par jour sur 30 jours">
            {stats.perDay.map((d) => (
              <div key={d.day} className="group relative flex h-full flex-1 items-end">
                <div
                  className={cn("w-full rounded-t-[3px]", d.count ? "bg-ink" : "bg-bone")}
                  style={{ height: `${Math.max((d.count / maxDay) * 100, 3)}%` }}
                />
                <span className="pointer-events-none absolute -top-7 left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-ink px-2 py-1 text-[10px] text-paper group-hover:block">
                  {d.day.slice(8, 10)}/{d.day.slice(5, 7)} · {d.count}
                </span>
              </div>
            ))}
          </div>
          <div className="mt-2 flex justify-between text-[10px] text-muted">
            <span>il y a 30 j</span>
            <span>aujourd&apos;hui</span>
          </div>
        </SectionCard>

        <SectionCard icon={Shirt} title="Ce qu'ils veulent voir" description="Plusieurs choix possibles, en % des répondants.">
          <Bars rows={stats.interests.map((i) => ({ label: i.label, count: i.count }))} total={stats.answered} />
        </SectionCard>

        <SectionCard icon={Tag} title="Prix juste pour un t-shirt" description="Un seul choix, en % des répondants.">
          <Bars rows={stats.prices.map((p) => ({ label: p.label, count: p.count }))} total={stats.prices.reduce((n, p) => n + p.count, 0)} />
        </SectionCard>

        <SectionCard
          icon={MousePointerClick}
          title="Provenance"
          description={
            <>
              Ajoute <code className="rounded bg-bone px-1">?utm_source=instagram</code> (ou tiktok, story…) à tes liens pour savoir ce qui convertit.
            </>
          }
        >
          <Bars rows={stats.sources.map((s) => ({ label: s.source, count: s.count }))} total={stats.total} />
        </SectionCard>

        <SectionCard icon={Users} title="Derniers inscrits" description="Les 50 plus récents. Tous reçoivent aussi la newsletter.">
          {stats.recent.length === 0 ? (
            <p className="text-sm text-muted">Aucune inscription pour l&apos;instant.</p>
          ) : (
            <ul className="max-h-80 divide-y divide-line overflow-y-auto text-sm">
              {stats.recent.map((s) => (
                <li key={s.email} className="flex items-center justify-between gap-3 py-2">
                  <span className="truncate font-medium">{s.email}</span>
                  <span className="shrink-0 text-xs text-muted">
                    {s.source ?? "direct"} · {dateFmt.format(new Date(s.at))}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      </div>
    </div>
  );
}

function Kpi({ label, value, hint }: { label: string; value: number | string; hint?: string }) {
  return (
    <div className="admin-card p-5">
      <p className="text-xs font-medium text-muted">{label}</p>
      <p className="admin-num mt-2 text-2xl font-extrabold md:text-3xl">{typeof value === "number" ? value.toLocaleString("fr-FR") : value}</p>
      {hint && <p className="mt-1 text-[11px] text-muted">{hint}</p>}
    </div>
  );
}

function Bars({ rows, total }: { rows: { label: string; count: number }[]; total: number }) {
  if (total === 0) return <p className="text-sm text-muted">Pas encore de réponses.</p>;
  return (
    <ul className="space-y-3">
      {rows.map((row) => {
        const pct = Math.round((row.count / total) * 100);
        return (
          <li key={row.label}>
            <div className="mb-1 flex justify-between text-sm">
              <span className="font-medium">{row.label}</span>
              <span className="admin-num text-muted">
                {pct} % <span className="text-xs">({row.count})</span>
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-bone">
              <div className="h-full rounded-full bg-ink" style={{ width: `${pct}%` }} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
