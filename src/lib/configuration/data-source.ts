import { loadServerConfig, type DataSourceMode } from "./env";

export type { DataSourceMode };

/**
 * Resolves the active data-source mode on the server without silently falling back
 * to seeded demo data when Supabase is explicitly required or misconfigured.
 */
export function resolveDataSourceMode(): {
  mode: DataSourceMode;
  supabaseConfigured: boolean;
  issues: string[];
} {
  const cfg = loadServerConfig();
  return {
    mode: cfg.dataSourceMode,
    supabaseConfigured: cfg.supabaseConfigured,
    issues: cfg.issues,
  };
}

export function isSupabaseRequired(): boolean {
  const cfg = loadServerConfig();
  return cfg.dataSourceMode === "supabase";
}
