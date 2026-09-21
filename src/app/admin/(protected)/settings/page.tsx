import { AdminPageHeader } from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { requirePermission } from "@/lib/auth/rbac";
import { createServiceClient } from "@/lib/supabase/server";
import { updateStoreSettingsAction } from "@/modules/admin/settings/actions";

export default async function AdminSettingsPage() {
  await requirePermission("settings:write");
  const db = createServiceClient();
  const { data: row } = await db.from("settings").select("value").eq("key", "store").maybeSingle();
  const settings = (row?.value ?? {}) as Record<string, unknown>;
  const social = (settings.social ?? {}) as Record<string, string>;

  return (
    <div>
      <AdminPageHeader title="Paramètres" description="Identité de la boutique. Les tarifs et délais de livraison se règlent dans Livraison." />

      <form action={updateStoreSettingsAction} className="max-w-2xl border border-line bg-paper p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="name">Nom de la boutique</Label>
            <Input id="name" name="name" defaultValue={(settings.name as string) ?? "NXT"} />
          </div>
          <div>
            <Label htmlFor="tagline">Slogan</Label>
            <Input id="tagline" name="tagline" defaultValue={(settings.tagline as string) ?? "More than clothes."} />
          </div>
          <div>
            <Label htmlFor="supportEmail">Email support</Label>
            <Input id="supportEmail" name="supportEmail" type="email" defaultValue={(settings.support_email as string) ?? ""} />
          </div>
          <div>
            <Label htmlFor="instagram">Instagram</Label>
            <Input id="instagram" name="instagram" defaultValue={social.instagram ?? ""} />
          </div>
          <div>
            <Label htmlFor="tiktok">TikTok</Label>
            <Input id="tiktok" name="tiktok" defaultValue={social.tiktok ?? ""} />
          </div>
        </div>
        <Button type="submit" className="mt-6">
          Enregistrer
        </Button>
      </form>
    </div>
  );
}
