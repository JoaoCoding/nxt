import "server-only";

import { cookies } from "next/headers";
import { nanoid } from "nanoid";
import { createServiceClient, createSessionClient } from "@/lib/supabase/server";

const CART_COOKIE = "nxt_cart_token";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 60; // 60 jours

async function getAuthenticatedCustomerId(): Promise<string | null> {
  const session = await createSessionClient();
  const {
    data: { user },
  } = await session.auth.getUser();
  return user?.id ?? null;
}

/**
 * Version lecture seule, pour les Server Components (Header, page panier,
 * page checkout). Next.js interdit d'écrire un cookie pendant le rendu d'un
 * Server Component (uniquement autorisé depuis un Server Action / Route
 * Handler) — cette fonction ne crée donc jamais de panier ni de cookie,
 * elle se contente de lire ce qui existe déjà. Tant qu'un visiteur n'a rien
 * ajouté au panier, `cartId` est `null` et l'UI affiche un panier vide.
 */
export async function getCurrentCart(): Promise<{ cartId: string | null; customerId: string | null }> {
  const db = createServiceClient();
  const customerId = await getAuthenticatedCustomerId();
  const cookieStore = await cookies();

  if (customerId) {
    const { data: existing } = await db
      .from("carts")
      .select("id")
      .eq("customer_id", customerId)
      .eq("status", "active")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    return { cartId: existing?.id ?? null, customerId };
  }

  const guestToken = cookieStore.get(CART_COOKIE)?.value;
  if (!guestToken) return { cartId: null, customerId: null };

  const { data: existing } = await db
    .from("carts")
    .select("id")
    .eq("session_token", guestToken)
    .eq("status", "active")
    .maybeSingle();
  return { cartId: existing?.id ?? null, customerId: null };
}

/**
 * Version lecture + écriture, réservée aux Server Actions (ajout au panier,
 * checkout) : crée le panier (et le cookie invité) s'il n'existe pas encore.
 * Le cookie ne stocke qu'un token opaque, jamais l'ID direct, pour limiter
 * l'énumération.
 */
export async function getOrCreateCart(): Promise<{ cartId: string; customerId: string | null }> {
  const db = createServiceClient();
  const customerId = await getAuthenticatedCustomerId();
  const cookieStore = await cookies();

  if (customerId) {
    const { data: existing } = await db
      .from("carts")
      .select("id")
      .eq("customer_id", customerId)
      .eq("status", "active")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (existing) return { cartId: existing.id, customerId };

    // Fusionne un éventuel panier invité en cours dans le nouveau panier client.
    const guestToken = cookieStore.get(CART_COOKIE)?.value;
    if (guestToken) {
      const { data: guestCart } = await db
        .from("carts")
        .select("id")
        .eq("session_token", guestToken)
        .eq("status", "active")
        .maybeSingle();
      if (guestCart) {
        await db.from("carts").update({ customer_id: customerId, status: "active", session_token: null }).eq("id", guestCart.id);
        return { cartId: guestCart.id, customerId };
      }
    }

    const { data: created } = await db
      .from("carts")
      .insert({ customer_id: customerId, status: "active" })
      .select("id")
      .single();
    return { cartId: created!.id, customerId };
  }

  const guestToken = cookieStore.get(CART_COOKIE)?.value;
  if (guestToken) {
    const { data: existing } = await db
      .from("carts")
      .select("id")
      .eq("session_token", guestToken)
      .eq("status", "active")
      .maybeSingle();
    if (existing) return { cartId: existing.id, customerId: null };
  }

  const token = nanoid(32);
  const { data: created } = await db.from("carts").insert({ session_token: token, status: "active" }).select("id").single();
  cookieStore.set(CART_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: COOKIE_MAX_AGE,
    path: "/",
  });
  return { cartId: created!.id, customerId: null };
}

export async function addItemToCart(cartId: string, variantId: string, quantity: number) {
  const db = createServiceClient();

  const { data: variant } = await db
    .from("product_variants")
    .select("id, price_cents, available_stock, is_active")
    .eq("id", variantId)
    .maybeSingle();

  if (!variant || !variant.is_active) return { error: "Ce produit n'est plus disponible." };

  // Une variante à 0 € vient d'une fiche encore incomplète (variantes générées,
  // prix pas encore saisis) : la vendre reviendrait à l'offrir.
  if (variant.price_cents <= 0) {
    return { error: "Ce produit n'est pas encore disponible à la vente." };
  }

  const { data: existingItem } = await db
    .from("cart_items")
    .select("id, quantity")
    .eq("cart_id", cartId)
    .eq("variant_id", variantId)
    .maybeSingle();

  const targetQuantity = (existingItem?.quantity ?? 0) + quantity;
  if (targetQuantity > variant.available_stock) {
    return { error: `Stock insuffisant (${variant.available_stock} disponible(s)).` };
  }

  if (existingItem) {
    await db.from("cart_items").update({ quantity: targetQuantity }).eq("id", existingItem.id);
  } else {
    await db.from("cart_items").insert({
      cart_id: cartId,
      variant_id: variantId,
      quantity,
      price_at_add_cents: variant.price_cents,
    });
  }

  return { error: null };
}

export async function updateCartItemQuantity(cartId: string, itemId: string, quantity: number) {
  const db = createServiceClient();

  if (quantity <= 0) {
    await db.from("cart_items").delete().eq("id", itemId).eq("cart_id", cartId);
    return { error: null };
  }

  const { data: itemRaw } = await db
    .from("cart_items")
    .select("id, variant_id, product_variants(available_stock)")
    .eq("id", itemId)
    .eq("cart_id", cartId)
    .maybeSingle();

  const item = itemRaw as unknown as { id: string; variant_id: string; product_variants: { available_stock: number } | null } | null;
  if (!item) return { error: "Article introuvable." };
  const stock = item.product_variants?.available_stock ?? 0;
  if (quantity > stock) return { error: `Stock insuffisant (${stock} disponible(s)).` };

  await db.from("cart_items").update({ quantity }).eq("id", itemId);
  return { error: null };
}

/**
 * Remplace la variante d'une ligne du panier (ex. suggestion « 1kg -20% »)
 * en conservant la quantité. Le format cible est parfois déjà une autre ligne
 * du panier (contrainte unique cart_id+variant_id) : on fusionne alors les
 * quantités au lieu de créer un doublon.
 */
export async function swapCartItemVariant(cartId: string, itemId: string, newVariantId: string) {
  const db = createServiceClient();

  const { data: item } = await db.from("cart_items").select("id, quantity").eq("id", itemId).eq("cart_id", cartId).maybeSingle();
  if (!item) return { error: "Article introuvable." };

  const { data: variant } = await db
    .from("product_variants")
    .select("id, price_cents, available_stock, is_active")
    .eq("id", newVariantId)
    .maybeSingle();
  if (!variant || !variant.is_active || variant.price_cents <= 0) return { error: "Ce format n'est plus disponible." };

  const { data: existing } = await db
    .from("cart_items")
    .select("id, quantity")
    .eq("cart_id", cartId)
    .eq("variant_id", newVariantId)
    .maybeSingle();

  if (existing && existing.id !== itemId) {
    const targetQuantity = existing.quantity + item.quantity;
    if (targetQuantity > variant.available_stock) {
      return { error: `Stock insuffisant (${variant.available_stock} disponible(s)).` };
    }
    await db.from("cart_items").update({ quantity: targetQuantity }).eq("id", existing.id);
    await db.from("cart_items").delete().eq("id", itemId);
    return { error: null };
  }

  if (item.quantity > variant.available_stock) {
    return { error: `Stock insuffisant (${variant.available_stock} disponible(s)).` };
  }
  await db.from("cart_items").update({ variant_id: newVariantId, price_at_add_cents: variant.price_cents }).eq("id", itemId);
  return { error: null };
}

export async function removeCartItem(cartId: string, itemId: string) {
  const db = createServiceClient();
  await db.from("cart_items").delete().eq("id", itemId).eq("cart_id", cartId);
}

export async function getCartItemCount(cartId: string | null) {
  if (!cartId) return 0;
  const db = createServiceClient();
  const { data } = await db.from("cart_items").select("quantity").eq("cart_id", cartId);
  return (data ?? []).reduce((sum, i) => sum + i.quantity, 0);
}

export async function clearCartCookieOnConversion(cartId: string) {
  const db = createServiceClient();
  await db.from("carts").update({ status: "converted" }).eq("id", cartId);
  const cookieStore = await cookies();
  cookieStore.delete(CART_COOKIE);
}
