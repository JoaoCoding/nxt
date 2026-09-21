import { AdminPageHeader } from "@/components/admin/page-header";
import { PreorderForm } from "@/components/admin/preorder-form";
import { requirePermission } from "@/lib/auth/rbac";
import { createServiceClient } from "@/lib/supabase/server";

export default async function NewPreorderPage() {
  await requirePermission("preorders:write");
  const db = createServiceClient();
  const { data: products } = await db.from("products").select("id, name").order("name");

  return (
    <div>
      <AdminPageHeader title="Nouvelle précommande" />
      <PreorderForm products={products ?? []} />
    </div>
  );
}
