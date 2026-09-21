import Link from "next/link";
import { AdminPageHeader } from "@/components/admin/page-header";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { requirePermission } from "@/lib/auth/rbac";
import { createServiceClient } from "@/lib/supabase/server";

export default async function AdminCollectionsPage() {
  await requirePermission("collections:read");
  const db = createServiceClient();
  const { data: collections } = await db.from("collections").select("id, name, slug, is_visible, position").order("position");

  return (
    <div>
      <AdminPageHeader title="Collections" actions={<ButtonLink href="/admin/collections/new">Nouvelle collection</ButtonLink>} />
      <div className="flex flex-col gap-3">
        {(collections ?? []).map((collection) => (
          <Link
            key={collection.id}
            href={`/admin/collections/${collection.id}`}
            className="flex items-center justify-between rounded-xl border border-line bg-paper px-5 py-4 hover:border-ink"
          >
            <span className="font-semibold">{collection.name}</span>
            <span className="text-sm text-muted">/{collection.slug}</span>
            <Badge variant={collection.is_visible ? "success" : "subtle"}>{collection.is_visible ? "Visible" : "Masquée"}</Badge>
          </Link>
        ))}
      </div>
    </div>
  );
}
