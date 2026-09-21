import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Rafraîchit la session Supabase Auth sur chaque requête (pattern officiel
 * @supabase/ssr). N'effectue aucune requête métier (pas de lookup DB ici) :
 * les redirects catalogue (slug renommé) sont gérés au niveau des pages
 * concernées (voir `notFoundOrRedirect` dans modules/catalog), pour ne pas
 * payer une requête Postgres sur CHAQUE navigation du site.
 */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    // Pas encore configuré (voir README.md §2) : on laisse passer la requête
    // plutôt que de faire planter CHAQUE page avec une erreur bas niveau du
    // SDK Supabase. Les pages elles-mêmes échoueront proprement si elles
    // ont besoin de données réelles.
    return response;
  }

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    }
  );

  await supabase.auth.getUser();

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif)$).*)"],
};
