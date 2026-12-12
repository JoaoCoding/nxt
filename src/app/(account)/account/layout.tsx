import Link from "next/link";
import { redirect } from "next/navigation";
import { Header } from "@/components/store/header";
import { Footer } from "@/components/store/footer";
import { createSessionClient } from "@/lib/supabase/server";
import { signOutAction } from "@/modules/customers/actions";

const links = [
  { href: "/account", label: "Vue d'ensemble" },
  { href: "/account/orders", label: "Commandes" },
  { href: "/account/loyalty", label: "Fidélité" },
  { href: "/account/addresses", label: "Adresses" },
];

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const session = await createSessionClient();
  const {
    data: { user },
  } = await session.auth.getUser();

  if (!user) redirect("/login");

  return (
    <>
      <Header />
      <main className="flex-1">
        <div className="nxt-container grid gap-10 py-10 md:py-16 lg:grid-cols-[220px_1fr]">
          <aside>
            <nav className="flex flex-row gap-2 overflow-x-auto lg:flex-col">
              {links.map((link) => (
                <Link key={link.href} href={link.href} className="whitespace-nowrap px-3 py-2 text-sm font-medium hover:bg-bone">
                  {link.label}
                </Link>
              ))}
            </nav>
            <form action={signOutAction} className="mt-6 hidden lg:block">
              <button type="submit" className="text-sm font-medium text-muted hover:text-danger">
                Se déconnecter
              </button>
            </form>
          </aside>
          <div>{children}</div>
        </div>
      </main>
      <Footer />
    </>
  );
}
