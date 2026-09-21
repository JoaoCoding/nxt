import "server-only";

import { on } from "@/lib/events";
import { getResendClient, EMAIL_FROM } from "@/lib/email/resend";
import { createServiceClient } from "@/lib/supabase/server";
import { formatMoney } from "@/lib/money";
import { OrderConfirmationEmail } from "./templates/order-confirmation";

/**
 * Enregistre tous les handlers d'événements internes (cf. lib/events.ts).
 * Ce fichier doit être importé une seule fois au démarrage du serveur
 * (voir src/instrumentation.ts) pour que les handlers soient actifs.
 */
export function registerNotificationHandlers() {
  on("order.paid", async ({ orderId }) => {
    const resend = getResendClient();
    if (!resend) return;

    const db = createServiceClient();
    const { data: order } = await db.from("orders").select("order_number, email, total_cents").eq("id", orderId).maybeSingle();
    if (!order) return;

    const { data: items } = await db.from("order_items").select("product_name, quantity, total_cents").eq("order_id", orderId);

    await resend.emails.send({
      from: EMAIL_FROM,
      to: order.email,
      subject: `Commande ${order.order_number} confirmée — NXT`,
      react: OrderConfirmationEmail({
        orderNumber: order.order_number,
        items: (items ?? []).map((i) => ({ name: i.product_name, quantity: i.quantity, totalFormatted: formatMoney(i.total_cents) })),
        totalFormatted: formatMoney(order.total_cents),
      }),
    });
  });

  on("order.shipped", async ({ orderId }) => {
    const resend = getResendClient();
    if (!resend) return;

    const db = createServiceClient();
    const { data: order } = await db.from("orders").select("order_number, email, tracking_number, tracking_url").eq("id", orderId).maybeSingle();
    if (!order) return;

    await resend.emails.send({
      from: EMAIL_FROM,
      to: order.email,
      subject: `Votre commande ${order.order_number} est expédiée — NXT`,
      html: `<p>Votre commande a été expédiée.</p>${order.tracking_number ? `<p>Numéro de suivi : ${order.tracking_number}</p>` : ""}${
        order.tracking_url ? `<p><a href="${order.tracking_url}">Suivre mon colis</a></p>` : ""
      }`,
    });
  });

  on("order.refunded", async ({ orderId, amountCents }) => {
    const resend = getResendClient();
    if (!resend) return;

    const db = createServiceClient();
    const { data: order } = await db.from("orders").select("order_number, email").eq("id", orderId).maybeSingle();
    if (!order) return;

    await resend.emails.send({
      from: EMAIL_FROM,
      to: order.email,
      subject: `Remboursement pour la commande ${order.order_number} — NXT`,
      html: `<p>Un remboursement de ${formatMoney(amountCents)} a été émis pour votre commande ${order.order_number}.</p>`,
    });
  });

  on("customer.created", async ({ customerId }) => {
    const resend = getResendClient();
    if (!resend) return;

    const db = createServiceClient();
    const { data: customer } = await db.from("customers").select("email, first_name").eq("id", customerId).maybeSingle();
    if (!customer) return;

    await resend.emails.send({
      from: EMAIL_FROM,
      to: customer.email,
      subject: "Bienvenue chez NXT",
      html: `<p>Bienvenue ${customer.first_name ?? ""}, votre compte NXT est prêt. More than clothes.</p>`,
    });
  });
}
