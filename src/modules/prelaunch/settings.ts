import { createClient } from "@supabase/supabase-js";

/**
 * Réglage de la pré-ouverture, piloté depuis Admin → Pré-ouverture et stocké
 * dans la table `settings` (clé `prelaunch`).
 *
 * Lu par le proxy à chaque navigation : on garde la valeur en mémoire
 * CACHE_MS pour ne pas payer une requête Postgres par page. Conséquence :
 * activer / désactiver prend effet en quelques secondes au plus.
 *
 * Pas de `import "server-only"` ici : le proxy ne s'exécute pas avec la
 * condition « react-server », le paquet y lèverait une erreur. Le module
 * n'est importé que par du code serveur (proxy, pages, actions).
 */
const SETTINGS_KEY = "prelaunch";
const CACHE_MS = 15_000;

export type PrelaunchConfig = {
  enabled: boolean;
  /** Date ISO de l'ouverture, ou null (la page dit alors « bientôt »). */
  opensAt: string | null;
  /** Valeur du cookie d'aperçu qui laisse l'admin voir la vraie boutique. */
  previewToken: string | null;
};

const DEFAULT_CONFIG: PrelaunchConfig = { enabled: false, opensAt: null, previewToken: null };

let cache: { value: PrelaunchConfig; at: number } | null = null;

function db() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function parse(value: unknown): PrelaunchConfig {
  const v = (value ?? {}) as Partial<PrelaunchConfig>;
  return {
    enabled: v.enabled === true,
    opensAt: typeof v.opensAt === "string" && v.opensAt ? v.opensAt : null,
    previewToken: typeof v.previewToken === "string" && v.previewToken ? v.previewToken : null,
  };
}

export async function getPrelaunchConfig({ fresh = false } = {}): Promise<PrelaunchConfig> {
  if (!fresh && cache && Date.now() - cache.at < CACHE_MS) return cache.value;
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) return DEFAULT_CONFIG;

  try {
    const { data, error } = await db().from("settings").select("value").eq("key", SETTINGS_KEY).maybeSingle();
    if (error) throw error;
    const value = parse(data?.value);
    cache = { value, at: Date.now() };
    return value;
  } catch (err) {
    console.error("[prelaunch] lecture du réglage impossible", err);
    // Base indisponible : on garde la dernière valeur connue plutôt que de basculer.
    return cache?.value ?? DEFAULT_CONFIG;
  }
}

export async function savePrelaunchConfig(value: PrelaunchConfig): Promise<void> {
  const { error } = await db().from("settings").upsert({ key: SETTINGS_KEY, value });
  if (error) throw new Error(`[prelaunch] enregistrement impossible : ${error.message}`);
  cache = { value, at: Date.now() };
}

/** Date d'ouverture seulement si elle est encore à venir (sinon pas de compte à rebours). */
export function upcomingOpening(config: PrelaunchConfig): string | null {
  if (!config.opensAt) return null;
  const time = new Date(config.opensAt).getTime();
  return Number.isNaN(time) || time <= Date.now() ? null : config.opensAt;
}
