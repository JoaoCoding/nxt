import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

/**
 * Client "session" — utilise la clé anon, respecte RLS.
 * A utiliser pour tout ce qui concerne l'identité de l'utilisateur courant
 * (auth.getUser(), lecture de son propre profil via RLS).
 */
export async function createSessionClient() {
  const cookieStore = await cookies();

  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Appelé depuis un Server Component : ignoré, le middleware
            // rafraîchit déjà la session sur les requêtes suivantes.
          }
        },
      },
    }
  );
}

/**
 * Client "service role" — contourne RLS. Réservé au code serveur uniquement
 * (Server Actions, Route Handlers). Ne JAMAIS exposer cette clé au client.
 * Utilisé pour : panier, commandes, stock, admin, tout ce qui touche
 * l'argent ou des données inter-utilisateurs.
 */
export function createServiceClient() {
  return createSupabaseClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } }
  );
}
