import { AdminPageHeader } from "@/components/admin/page-header";
import { CollectionForm } from "@/components/admin/collection-form";
import { requirePermission } from "@/lib/auth/rbac";
import { createCollectionAction } from "@/modules/admin/collections/actions";

export default async function NewCollectionPage() {
  await requirePermission("collections:write");
  return (
    <div>
      <AdminPageHeader title="Nouvelle collection" />
      <CollectionForm action={createCollectionAction} submitLabel="Créer la collection" />
    </div>
  );
}
