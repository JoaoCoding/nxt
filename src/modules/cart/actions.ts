"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { addToCartSchema, applyDiscountSchema, updateCartItemSchema } from "@/lib/validation/schemas";
import { DISCOUNT_COOKIE } from "@/lib/constants";
import { addItemToCart, getOrCreateCart, removeCartItem, swapCartItemVariant, updateCartItemQuantity } from "./service";

export type CartActionState = { error: string | null; success?: boolean };

export async function addToCartAction(_prev: CartActionState, formData: FormData): Promise<CartActionState> {
  const parsed = addToCartSchema.safeParse({
    variantId: formData.get("variantId"),
    quantity: Number(formData.get("quantity") ?? 1),
  });
  if (!parsed.success) return { error: "Requête invalide." };

  const { cartId } = await getOrCreateCart();
  const result = await addItemToCart(cartId, parsed.data.variantId, parsed.data.quantity);
  revalidatePath("/cart");
  revalidatePath("/checkout");
  return { error: result.error, success: !result.error };
}

export async function updateCartItemAction(_prev: CartActionState, formData: FormData): Promise<CartActionState> {
  const parsed = updateCartItemSchema.safeParse({
    itemId: formData.get("itemId"),
    quantity: Number(formData.get("quantity") ?? 0),
  });
  if (!parsed.success) return { error: "Requête invalide." };

  const { cartId } = await getOrCreateCart();
  const result = await updateCartItemQuantity(cartId, parsed.data.itemId, parsed.data.quantity);
  revalidatePath("/cart");
  revalidatePath("/checkout");
  return { error: result.error, success: !result.error };
}

export async function swapCartItemVariantAction(_prev: CartActionState, formData: FormData): Promise<CartActionState> {
  const itemId = String(formData.get("itemId") ?? "");
  const newVariantId = String(formData.get("newVariantId") ?? "");
  if (!itemId || !newVariantId) return { error: "Requête invalide." };

  const { cartId } = await getOrCreateCart();
  const result = await swapCartItemVariant(cartId, itemId, newVariantId);
  revalidatePath("/cart");
  revalidatePath("/checkout");
  return { error: result.error, success: !result.error };
}

export async function removeCartItemAction(formData: FormData) {
  const itemId = String(formData.get("itemId") ?? "");
  if (!itemId) return;
  const { cartId } = await getOrCreateCart();
  await removeCartItem(cartId, itemId);
  revalidatePath("/cart");
  revalidatePath("/checkout");
}

export async function applyDiscountAction(_prev: CartActionState, formData: FormData): Promise<CartActionState> {
  const parsed = applyDiscountSchema.safeParse({ code: formData.get("code") });
  if (!parsed.success) return { error: "Code invalide." };

  const cookieStore = await cookies();
  cookieStore.set(DISCOUNT_COOKIE, parsed.data.code, {
    httpOnly: false,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 7,
    path: "/",
  });
  revalidatePath("/cart");
  revalidatePath("/checkout");
  revalidatePath("/checkout");
  return { error: null, success: true };
}

export async function removeDiscountAction() {
  const cookieStore = await cookies();
  cookieStore.delete(DISCOUNT_COOKIE);
  revalidatePath("/cart");
  revalidatePath("/checkout");
  revalidatePath("/checkout");
}
