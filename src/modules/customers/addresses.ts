"use server";

import { revalidatePath } from "next/cache";
import { createServiceClient, createSessionClient } from "@/lib/supabase/server";
import { addressSchema } from "@/lib/validation/schemas";

async function requireCustomerId() {
  const session = await createSessionClient();
  const {
    data: { user },
  } = await session.auth.getUser();
  if (!user) throw new Error("Non authentifié");
  return user.id;
}

export async function addAddressAction(formData: FormData) {
  const customerId = await requireCustomerId();
  const parsed = addressSchema.safeParse({
    fullName: formData.get("fullName"),
    line1: formData.get("line1"),
    line2: formData.get("line2") ?? "",
    city: formData.get("city"),
    postalCode: formData.get("postalCode"),
    countryCode: formData.get("countryCode") ?? "FR",
    phone: formData.get("phone") ?? "",
  });
  if (!parsed.success) return;

  const db = createServiceClient();
  await db.from("addresses").insert({
    customer_id: customerId,
    type: "shipping",
    full_name: parsed.data.fullName,
    line1: parsed.data.line1,
    line2: parsed.data.line2 || null,
    city: parsed.data.city,
    postal_code: parsed.data.postalCode,
    country_code: parsed.data.countryCode,
    phone: parsed.data.phone || null,
  });

  revalidatePath("/account/addresses");
}

export async function deleteAddressAction(formData: FormData) {
  const customerId = await requireCustomerId();
  const addressId = String(formData.get("addressId") ?? "");
  if (!addressId) return;

  const db = createServiceClient();
  await db.from("addresses").delete().eq("id", addressId).eq("customer_id", customerId);
  revalidatePath("/account/addresses");
}
