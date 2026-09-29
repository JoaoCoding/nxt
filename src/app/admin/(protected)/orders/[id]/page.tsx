import { notFound } from "next/navigation";
import { AdminPageHeader } from "@/components/admin/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/input";
import { formatMoney } from "@/lib/money";
import { requirePermission } from "@/lib/auth/rbac";
import { getAdminOrderById } from "@/modules/admin/orders/queries";
import { createRefundAction, updateOrderStatusAction } from "@/modules/admin/orders/actions";

export default async function AdminOrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePermission("orders:read");
  const { id } = await params;
  const data = await getAdminOrderById(id);
  if (!data) notFound();

  const { order, items, history, refunds } = data;
  const address = order.shipping_address as Record<string, string> | null;
  const refundedTotal = refunds.reduce((sum, r) => sum + r.amount_cents, 0);
  const remainingRefundable = (order.total_cents - refundedTotal) / 100;

  return (
    <div>
      <AdminPageHeader
        title={order.order_number}
        description={order.email}
        actions={<Badge variant={order.status === "cancelled" ? "danger" : "outline"}>{order.status}</Badge>}
      />

      {order.internal_note && (
        <div className="mb-6 rounded-lg border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger">{order.internal_note}</div>
      )}

      {/* À EXPÉDIER — adresse et articles regroupés en premier, pour préparer l'envoi
          d'un coup d'œil sans avoir à recoller les deux blocs mentalement. */}
      <section className="mb-8 grid gap-6 rounded-2xl border border-line bg-paper p-6 shadow-sm lg:grid-cols-[280px_1fr]">
        <div>
          <h2 className="mb-3 nxt-display text-lg">Adresse de livraison</h2>
          {address ? (
            <p className="text-sm leading-relaxed">
              {address.fullName}
              <br />
              {address.line1} {address.line2}
              <br />
              {address.postalCode} {address.city}
              <br />
              {address.countryCode}
              {address.phone && (
                <>
                  <br />
                  {address.phone}
                </>
              )}
            </p>
          ) : (
            <p className="text-sm text-muted">Aucune adresse enregistrée.</p>
          )}
        </div>

        <div>
          <h2 className="mb-3 nxt-display text-lg">Articles à envoyer</h2>
          <div className="flex flex-col">
            {items.map((item) => (
              <div key={item.id} className="flex justify-between border-b border-line py-2 text-sm last:border-0">
                <span>
                  {item.product_name} {item.variant_title ? `— ${item.variant_title}` : ""} × {item.quantity}
                </span>
                <span className="font-semibold">{formatMoney(item.total_cents)}</span>
              </div>
            ))}
          </div>
          <dl className="mt-4 flex flex-col gap-1 border-t border-line pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted">Sous-total</dt>
              <dd>{formatMoney(order.subtotal_cents)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Réduction</dt>
              <dd>-{formatMoney(order.discount_cents)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Livraison</dt>
              <dd>{formatMoney(order.shipping_cents)}</dd>
            </div>
            <div className="flex justify-between font-semibold">
              <dt>Total</dt>
              <dd>{formatMoney(order.total_cents)}</dd>
            </div>
          </dl>
        </div>
      </section>

      <div className="flex flex-col gap-6">
        <section className="border border-line bg-paper p-6">
          <h2 className="mb-4 nxt-display text-lg">Mettre à jour le statut</h2>
          <form action={updateOrderStatusAction} className="flex flex-col gap-3">
            <input type="hidden" name="orderId" value={order.id} />
            <Select name="status" defaultValue={order.status}>
              <option value="pending">En attente</option>
              <option value="paid">Payée</option>
              <option value="processing">En préparation</option>
              <option value="shipped">Expédiée</option>
              <option value="delivered">Livrée</option>
              <option value="cancelled">Annulée</option>
            </Select>
            <div className="grid grid-cols-3 gap-2">
              <Input name="carrier" placeholder="Transporteur" defaultValue={order.carrier ?? ""} />
              <Input name="trackingNumber" placeholder="N° de suivi" defaultValue={order.tracking_number ?? ""} />
              <Input name="trackingUrl" placeholder="URL de suivi" defaultValue={order.tracking_url ?? ""} />
            </div>
            <Textarea name="note" placeholder="Note interne (optionnel)" rows={2} />
            <Button type="submit" className="w-fit">
              Mettre à jour
            </Button>
          </form>
        </section>

        <section className="border border-line bg-paper p-6">
          <h2 className="mb-4 nxt-display text-lg">Remboursement</h2>
          {refunds.length > 0 && (
            <div className="mb-3 flex flex-col gap-1 text-sm text-muted">
              {refunds.map((r) => (
                <p key={r.id}>
                  {formatMoney(r.amount_cents)} remboursé le {new Date(r.created_at).toLocaleDateString("fr-FR")}
                </p>
              ))}
            </div>
          )}
          {remainingRefundable > 0 ? (
            <form action={createRefundAction} className="flex gap-2">
              <input type="hidden" name="orderId" value={order.id} />
              <Input name="amount" type="number" step="0.01" max={remainingRefundable} placeholder={`Max ${remainingRefundable.toFixed(2)} €`} />
              <Input name="reason" placeholder="Raison (optionnel)" />
              <Button type="submit" variant="danger">
                Rembourser
              </Button>
            </form>
          ) : (
            <p className="text-sm text-muted">Commande intégralement remboursée.</p>
          )}
        </section>

        <section className="border border-line bg-paper p-6">
          <h2 className="mb-4 nxt-display text-lg">Historique</h2>
          <div className="flex flex-col gap-2 text-sm">
            {history.map((h) => (
              <div key={h.id} className="flex justify-between border-b border-line pb-2 last:border-0">
                <span>
                  <strong className="capitalize">{h.status}</strong> {h.note ? `— ${h.note}` : ""}
                </span>
                <span className="text-muted">{new Date(h.created_at).toLocaleString("fr-FR")}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
