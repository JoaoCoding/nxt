import { notFound } from "next/navigation";
import { createSessionClient } from "@/lib/supabase/server";
import { formatMoney } from "@/lib/money";
import { getOrderDetailForCustomer } from "@/modules/orders/queries";

export default async function OrderDetailPage({ params }: { params: Promise<{ orderNumber: string }> }) {
  const { orderNumber } = await params;
  const session = await createSessionClient();
  const {
    data: { user },
  } = await session.auth.getUser();

  const result = await getOrderDetailForCustomer(user!.id, orderNumber);
  if (!result) notFound();
  const { order, items } = result;
  const address = order.shipping_address as Record<string, string> | null;

  return (
    <div>
      <h1 className="font-display text-3xl font-black tracking-tight">{order.order_number}</h1>
      <p className="mt-1 text-sm text-muted">Commandée le {new Date(order.created_at).toLocaleDateString("fr-FR")}</p>

      {order.tracking_number && (
        <div className="mt-4 rounded-lg bg-bone px-4 py-3 text-sm">
          Suivi : <strong>{order.tracking_number}</strong> ({order.carrier})
          {order.tracking_url && (
            <a href={order.tracking_url} target="_blank" rel="noreferrer" className="ml-2 underline">
              Suivre le colis
            </a>
          )}
        </div>
      )}

      <div className="mt-6 grid gap-8 md:grid-cols-2">
        <div className="rounded-2xl border border-line p-6">
          <h2 className="mb-4 font-display text-lg font-bold uppercase tracking-tight">Articles</h2>
          <div className="flex flex-col gap-3">
            {items.map((item) => (
              <div key={item.id} className="flex justify-between text-sm">
                <span>
                  {item.product_name} {item.variant_title ? `— ${item.variant_title}` : ""} × {item.quantity}
                </span>
                <span className="font-semibold">{formatMoney(item.total_cents)}</span>
              </div>
            ))}
          </div>
          <dl className="mt-4 flex flex-col gap-2 border-t border-line pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted">Sous-total</dt>
              <dd>{formatMoney(order.subtotal_cents)}</dd>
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

        {address && (
          <div className="rounded-2xl border border-line p-6">
            <h2 className="mb-4 font-display text-lg font-bold uppercase tracking-tight">Adresse de livraison</h2>
            <p className="text-sm leading-relaxed">
              {address.fullName}
              <br />
              {address.line1}
              {address.line2 && (
                <>
                  <br />
                  {address.line2}
                </>
              )}
              <br />
              {address.postalCode} {address.city}
              <br />
              {address.countryCode}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
