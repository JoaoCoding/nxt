import { AdminPageHeader } from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { requirePermission } from "@/lib/auth/rbac";
import { createServiceClient } from "@/lib/supabase/server";
import { setNutritionEnabledAction, updateStoreSettingsAction } from "@/modules/admin/settings/actions";
import { getNutritionEnabled } from "@/modules/content/settings";

export default async function AdminSettingsPage() {
  await requirePermission("settings:write");
  const db = createServiceClient();
  const { data: row } = await db.from("settings").select("value").eq("key", "store").maybeSingle();
  const settings = (row?.value ?? {}) as Record<string, unknown>;
  const nutritionEnabled = await getNutritionEnabled();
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
            <Input id="tagline" name="tagline" defaultValue={(settings.tagline as string) ?? "More than sport."} />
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

      <section className="mt-8 max-w-2xl border border-line bg-paper p-6">
        <h2 className="nxt-display text-lg">Univers Nutrition</h2>
        <p className="mt-2 text-sm text-muted">
          {nutritionEnabled
            ? "La nutrition est affichée sur le site. Désactivez-la pour la masquer partout : menu, pied de page, page Performance, boutique, recherche, accueil et fiches produit."
            : "La nutrition est actuellement masquée sur le site. Les produits et catégories ne sont pas supprimés : réactivez-la pour tout retrouver."}
        </p>
        <form action={setNutritionEnabledAction} className="mt-4">
          <input type="hidden" name="enabled" value={nutritionEnabled ? "false" : "true"} />
          <Button type="submit" variant={nutritionEnabled ? "outline" : "primary"}>
            {nutritionEnabled ? "Désactiver la nutrition" : "Réactiver la nutrition"}
          </Button>
        </form>
      </section>
    </div>
  );
}
