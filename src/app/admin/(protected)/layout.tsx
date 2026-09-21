import { redirect } from "next/navigation";
import { getCurrentAdmin } from "@/lib/auth/rbac";
import { AdminSidebar } from "@/components/admin/sidebar";

export default async function AdminProtectedLayout({ children }: { children: React.ReactNode }) {
  const admin = await getCurrentAdmin();
  if (!admin) redirect("/admin/login");

  return (
    <div className="flex min-h-screen bg-bone">
      <AdminSidebar fullName={admin.fullName} email={admin.email} role={admin.role} />
      <main className="flex-1 overflow-x-hidden p-6 md:p-10">{children}</main>
    </div>
  );
}
