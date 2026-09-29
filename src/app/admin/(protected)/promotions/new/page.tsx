import { AdminPageHeader } from "@/components/admin/page-header";
import { DiscountForm } from "@/components/admin/discount-form";
import { requirePermission } from "@/lib/auth/rbac";
import { createServiceClient } from "@/lib/supabase/server";

export default async function NewPromotionPage() {
  await requirePermission("promotions:write");

  const db = createServiceClient();
  const [{ data: products }, { data: collections }] = await Promise.all([
    db.from("products").select("id, name").order("name"),
    db.from("collections").select("id, name").order("name"),
  ]);

  return (
    <div>
      <AdminPageHeader title="Nouveau code promo" />
      <DiscountForm products={products ?? []} collections={collections ?? []} />
    </div>
  );
}
