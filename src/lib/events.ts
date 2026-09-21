import "server-only";

/**
 * Dispatcher d'événements internes, volontairement minimal (backend.md §23).
 * Pas de queue externe, pas de Kafka : un simple registre de handlers en mémoire,
 * exécutés en fire-and-forget dans le processus du serveur Next.js.
 *
 * Suffisant pour le volume visé (§30-31). Si un vrai découplage devient nécessaire
 * (gros volume, retries, replay), ce fichier est le seul point à remplacer par un
 * vrai worker/queue (ex. Supabase Queues, QStash) sans toucher au reste du code
 * métier, qui ne connaît que `emit()`.
 */

export type NxtEvent =
  | { type: "order.paid"; orderId: string }
  | { type: "order.shipped"; orderId: string }
  | { type: "order.cancelled"; orderId: string }
  | { type: "order.refunded"; orderId: string; amountCents: number }
  | { type: "preorder.goal_reached"; preorderId: string }
  | { type: "customer.created"; customerId: string };

type Handler<E extends NxtEvent = NxtEvent> = (event: E) => Promise<void> | void;

const handlers = new Map<NxtEvent["type"], Handler[]>();

export function on<T extends NxtEvent["type"]>(
  type: T,
  handler: Handler<Extract<NxtEvent, { type: T }>>
) {
  const list = handlers.get(type) ?? [];
  list.push(handler as Handler);
  handlers.set(type, list);
}

export async function emit(event: NxtEvent) {
  const list = handlers.get(event.type) ?? [];
  const results = await Promise.allSettled(list.map((h) => h(event)));
  for (const r of results) {
    if (r.status === "rejected") {
      console.error(`[events] handler failed for ${event.type}:`, r.reason);
    }
  }
}
