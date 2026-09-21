import { AdminPageHeader } from "@/components/admin/page-header";
import { ProductForm } from "@/components/admin/product-form";
import { requirePermission } from "@/lib/auth/rbac";
import { createServiceClient } from "@/lib/supabase/server";
import { createProductAction } from "@/modules/admin/products/actions";

export default async function NewProductPage() {
  await requirePermission("products:write");
  const db = createServiceClient();
  const { data: categories } = await db.from("categories").select("id, name, kind").order("name");

  return (
    <div>
      <AdminPageHeader title="Nouveau produit" />
      <ProductForm action={createProductAction} categories={categories ?? []} submitLabel="Créer le produit" />
    </div>
  );
}
