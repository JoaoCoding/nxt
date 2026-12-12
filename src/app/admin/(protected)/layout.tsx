import { redirect } from "next/navigation";
import { Bricolage_Grotesque } from "next/font/google";
import { getCurrentAdmin } from "@/lib/auth/rbac";
import { roleHasPermission } from "@/lib/auth/permissions";
import { createServiceClient } from "@/lib/supabase/server";
import { AdminSidebar } from "@/components/admin/sidebar";

// Police des chiffres/titres de l'admin (les chiffres clés ont plus de caractère).
const adminDisplay = Bricolage_Grotesque({ variable: "--font-admin", subsets: ["latin"], display: "swap" });

export default async function AdminProtectedLayout({ children }: { children: React.ReactNode }) {
  const admin = await getCurrentAdmin();
  if (!admin) redirect("/admin/login");

  const badges: Record<string, number> = {};
  if (roleHasPermission(admin.role, "orders:read")) {
    const { count } = await createServiceClient()
      .from("orders")
      .select("id", { count: "exact", head: true })
      .eq("payment_status", "paid")
      .eq("fulfillment_status", "unfulfilled");
    if (count) badges["/admin/orders"] = count;
  }

  return (
    <div className={`${adminDisplay.variable} admin-app flex min-h-screen bg-[#f2f2f0]`}>
      <AdminSidebar fullName={admin.fullName} email={admin.email} role={admin.role} badges={badges} />
      <main className="min-w-0 flex-1 overflow-x-clip px-4 pb-12 pt-20 md:px-10 md:py-10">{children}</main>
    </div>
  );
}
