import Image from "next/image";
import Link from "next/link";
import { SITE_NAME } from "@/lib/constants";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="flex flex-col items-center justify-center bg-bone px-4 py-16 lg:bg-paper lg:px-16">
        <div className="w-full max-w-sm">
          <Link href="/" aria-label={SITE_NAME} className="mb-8 flex justify-center lg:hidden">
            <Image src="/logo.png" alt={SITE_NAME} width={528} height={147} priority className="h-9 w-auto" />
          </Link>
          <div className="border border-line bg-paper p-8 shadow-sm lg:border-0 lg:p-0 lg:shadow-none">{children}</div>
        </div>
      </div>

      <aside className="hidden items-center justify-center bg-bone lg:flex">
        <Link href="/" aria-label={SITE_NAME}>
          <Image src="/logo.png" alt={SITE_NAME} width={528} height={147} priority className="h-16 w-auto xl:h-20" />
        </Link>
      </aside>
    </div>
  );
}
