import Link from "next/link";
import { AdminPageHeader } from "@/components/admin/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { formatMoney } from "@/lib/money";
import { requirePermission } from "@/lib/auth/rbac";
import { createServiceClient } from "@/lib/supabase/server";
import { getShippingSettings } from "@/modules/content/settings";
import { markOrderShippedAction, updateShippingSettingsAction } from "@/modules/admin/shipping/actions";

export default async function AdminShippingPage() {
  await requirePermission("shipping:write");
  const db = createServiceClient();

  const [shipping, { data: toShip }, { data: shipped }] = await Promise.all([
    getShippingSettings(),
    db
      .from("orders")
      .select("id, order_number, email, shipping_method, total_cents, created_at, shipping_address")
      .in("status", ["paid", "processing"])
      .order("created_at", { ascending: true })
      .limit(50),
    db
      .from("orders")
      .select("id, order_number, carrier, tracking_number, shipped_at")
      .eq("status", "shipped")
      .order("shipped_at", { ascending: false })
      .limit(10),
  ]);

  return (
    <div>
      <AdminPageHeader
        title="Livraison"
        description="Tarifs, délais, transporteurs et commandes à expédier."
      />

      {/* COMMANDES À EXPÉDIER */}
      <section className="mb-10">
        <div className="mb-4 flex items-end justify-between">
          <div>
            <h2 className="nxt-display text-lg">À expédier</h2>
            <p className="text-sm text-muted">Commandes payées en attente d&apos;expédition.</p>
          </div>
          <Badge variant={(toShip ?? []).length > 0 ? "ink" : "subtle"}>{(toShip ?? []).length} en attente</Badge>
        </div>

        {(toShip ?? []).length === 0 ? (
          <p className="rounded-xl border border-dashed border-line px-5 py-8 text-center text-sm text-muted">
            Aucune commande en attente d&apos;expédition.
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            {(toShip ?? []).map((order) => {
              const address = order.shipping_address as Record<string, string> | null;
              return (
                <div key={order.id} className="rounded-xl border border-line bg-paper p-5">
                  <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <Link href={`/admin/orders/${order.id}`} className="font-semibold hover:underline">
                        {order.order_number}
                      </Link>
                      <p className="text-xs text-muted">
                        {order.email} · {new Date(order.created_at).toLocaleDateString("fr-FR")} ·{" "}
                        {order.shipping_method === "express" ? "Express" : "Standard"}
                      </p>
                      {address && (
                        <p className="mt-1 text-xs text-muted">
                          {address.fullName} — {address.line1}, {address.postalCode} {address.city} ({address.countryCode})
                        </p>
                      )}
                    </div>
                    <span className="text-sm font-semibold">{formatMoney(order.total_cents)}</span>
                  </div>

                  <form action={markOrderShippedAction} className="flex flex-wrap items-end gap-2">
                    <input type="hidden" name="orderId" value={order.id} />
                    <div className="w-40">
                      <Label htmlFor={`carrier-${order.id}`}>Transporteur</Label>
                      <Input
                        id={`carrier-${order.id}`}
                        name="carrier"
                        list="nxt-carriers"
                        defaultValue={shipping.carriers[0] ?? ""}
                        className="h-9"
                      />
                    </div>
                    <div className="w-44">
                      <Label htmlFor={`tracking-${order.id}`}>N° de suivi</Label>
                      <Input id={`tracking-${order.id}`} name="trackingNumber" className="h-9" />
                    </div>
                    <div className="min-w-[180px] flex-1">
                      <Label htmlFor={`url-${order.id}`}>URL de suivi</Label>
                      <Input id={`url-${order.id}`} name="trackingUrl" className="h-9" placeholder="https://..." />
                    </div>
                    <Button type="submit" size="sm">
                      Marquer expédiée
                    </Button>
                  </form>
                </div>
              );
            })}
            <datalist id="nxt-carriers">
              {shipping.carriers.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </div>
        )}
      </section>

      <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
        {/* TARIFS ET DÉLAIS */}
        <section className="rounded-xl border border-line bg-paper p-6">
          <h2 className="nxt-display mb-1 text-lg">Tarifs et délais</h2>
          <p className="mb-5 text-sm text-muted">
            Ces valeurs sont appliquées au panier et au checkout — le client ne peut pas les modifier.
          </p>

          <form action={updateShippingSettingsAction} className="flex flex-col gap-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="standard">Livraison standard (€)</Label>
                <Input id="standard" name="standard" type="number" step="0.01" min={0} defaultValue={(shipping.standardCents / 100).toFixed(2)} />
              </div>
              <div>
                <Label htmlFor="standardDelay">Délai standard</Label>
                <Input id="standardDelay" name="standardDelay" defaultValue={shipping.standardDelay} />
              </div>
            </div>

            <label className="flex items-center gap-2 text-sm font-medium">
              <input type="checkbox" name="expressEnabled" defaultChecked={shipping.expressEnabled} className="accent-ink" />
              Proposer la livraison express
            </label>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="express">Livraison express (€)</Label>
                <Input id="express" name="express" type="number" step="0.01" min={0} defaultValue={(shipping.expressCents / 100).toFixed(2)} />
              </div>
              <div>
                <Label htmlFor="expressDelay">Délai express</Label>
                <Input id="expressDelay" name="expressDelay" defaultValue={shipping.expressDelay} />
              </div>
            </div>

            <div>
              <Label htmlFor="freeThreshold">Seuil de livraison gratuite (€)</Label>
              <Input id="freeThreshold" name="freeThreshold" type="number" step="0.01" min={0} defaultValue={(shipping.freeThresholdCents / 100).toFixed(2)} />
              <p className="mt-1 text-xs text-muted">Mettre 0 pour offrir la livraison sur toutes les commandes.</p>
            </div>

            <div>
              <Label htmlFor="carriers">Transporteurs (séparés par des virgules)</Label>
              <Input id="carriers" name="carriers" defaultValue={shipping.carriers.join(", ")} />
            </div>

            <div>
              <Label htmlFor="returnsPolicy">Politique de retour</Label>
              <Textarea id="returnsPolicy" name="returnsPolicy" rows={3} defaultValue={shipping.returnsPolicy} />
            </div>

            <Button type="submit" className="w-fit">
              Enregistrer
            </Button>
          </form>
        </section>

        {/* DERNIÈRES EXPÉDITIONS */}
        <aside className="h-fit rounded-xl border border-line bg-paper p-6">
          <h2 className="nxt-display mb-4 text-lg">Dernières expéditions</h2>
          <div className="flex flex-col gap-3 text-sm">
            {(shipped ?? []).length === 0 && <p className="text-muted">Aucune expédition pour le moment.</p>}
            {(shipped ?? []).map((order) => (
              <div key={order.id} className="border-b border-line pb-2 last:border-0">
                <Link href={`/admin/orders/${order.id}`} className="font-semibold hover:underline">
                  {order.order_number}
                </Link>
                <p className="text-xs text-muted">
                  {order.carrier ?? "—"} {order.tracking_number ?? ""}
                  {order.shipped_at ? ` · ${new Date(order.shipped_at).toLocaleDateString("fr-FR")}` : ""}
                </p>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}
