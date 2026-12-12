import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { PRELAUNCH_PATH, PRELAUNCH_PREVIEW_COOKIE } from "@/lib/prelaunch";
import { getPrelaunchConfig } from "@/modules/prelaunch/settings";

/**
 * Rafraîchit la session Supabase Auth sur chaque requête (pattern officiel
 * @supabase/ssr). Seule lecture métier : le réglage de pré-ouverture, gardé
 * en cache quelques secondes (cf. modules/prelaunch/settings.ts). Sinon :
 * les redirects catalogue (slug renommé) sont gérés au niveau des pages
 * concernées (voir `notFoundOrRedirect` dans modules/catalog), pour ne pas
 * payer une requête Postgres sur CHAQUE navigation du site.
 */
export async function proxy(request: NextRequest) {
  const prelaunchResponse = await handlePrelaunch(request);
  if (prelaunchResponse) return prelaunchResponse;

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

/**
 * Pré-ouverture (interrupteur dans Admin → Pré-ouverture) : quand elle est
 * active, « / » affiche la page /bientot et les autres pages boutique y
 * renvoient. Restent accessibles : l'admin, l'API (webhooks, désinscription),
 * les pages légales et les fichiers techniques. Le cookie d'aperçu (posé
 * depuis l'admin) laisse voir la vraie boutique.
 * Retourne null quand la requête doit suivre son cours normal.
 */
const PRELAUNCH_OPEN_PREFIXES = [PRELAUNCH_PATH, "/admin", "/api", "/pages/", "/robots.txt", "/sitemap.xml", "/icon", "/favicon"];

async function handlePrelaunch(request: NextRequest): Promise<NextResponse | null> {
  const { pathname } = request.nextUrl;
  if (PRELAUNCH_OPEN_PREFIXES.some((prefix) => pathname.startsWith(prefix))) return null;

  const prelaunch = await getPrelaunchConfig();
  if (!prelaunch.enabled) return null;

  const preview = request.cookies.get(PRELAUNCH_PREVIEW_COOKIE)?.value;
  if (preview && preview === prelaunch.previewToken) return null;

  const url = request.nextUrl.clone();
  if (pathname === "/") {
    url.pathname = PRELAUNCH_PATH;
    return NextResponse.rewrite(url);
  }
  // Les paramètres (utm_source, ref) sont conservés pour les statistiques.
  url.pathname = "/";
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif)$).*)"],
};
