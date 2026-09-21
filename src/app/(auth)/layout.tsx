import Link from "next/link";
import { SITE_NAME } from "@/lib/constants";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-bone px-4 py-16">
      <Link href="/" className="mb-8 font-display text-3xl font-black tracking-tight">
        {SITE_NAME}
      </Link>
      <div className="w-full max-w-sm rounded-2xl border border-line bg-paper p-8 shadow-sm">{children}</div>
    </div>
  );
}
