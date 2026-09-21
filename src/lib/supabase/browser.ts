import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "@/types/database";

/**
 * Client navigateur — clé anon uniquement, respecte RLS.
 * Utilisé uniquement pour l'auth (login/signup/reset password) côté client.
 * Toute donnée métier (catalogue, panier, commandes) transite par le serveur.
 */
export function createBrowserSupabaseClient() {
  return createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
