import { AdminPageHeader } from "@/components/admin/page-header";
import { DiscountForm } from "@/components/admin/discount-form";
import { requirePermission } from "@/lib/auth/rbac";

export default async function NewPromotionPage() {
  await requirePermission("promotions:write");
  return (
    <div>
      <AdminPageHeader title="Nouveau code promo" />
      <DiscountForm />
    </div>
  );
}
