import { z } from "zod";

export type AppMode = "demo" | "development" | "production";
export type DataSourceMode = "demo" | "supabase";

const OptionalNonEmptyUrl = z
  .string()
  .trim()
  .url("Must be a valid URL")
  .optional()
  .or(z.literal(""));

const OptionalNonEmptyString = z.string().trim().optional().or(z.literal(""));

const EnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  NEXT_PUBLIC_DATA_SOURCE_MODE: z
    .enum(["demo", "supabase", "auto"])
    .optional()
    .default("auto"),
  NEXT_PUBLIC_SUPABASE_URL: OptionalNonEmptyUrl,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: OptionalNonEmptyString,
  SUPABASE_SERVICE_ROLE_KEY: OptionalNonEmptyString,
  LOG_LEVEL: z
    .enum(["debug", "info", "warn", "error"])
    .optional()
    .default("info"),
});

export interface ServerConfig {
  nodeEnv: "development" | "test" | "production";
  appMode: AppMode;
  dataSourceMode: DataSourceMode;
  supabaseConfigured: boolean;
  supabaseUrl: string | null;
  supabaseAnonKey: string | null;
  hasServiceRoleKey: boolean;
  logLevel: "debug" | "info" | "warn" | "error";
  issues: string[];
}

/**
 * Validates server environment variables without throwing during demo-mode boot.
 * Explicit `NEXT_PUBLIC_DATA_SOURCE_MODE=supabase` in production surfaces
 * misconfiguration clearly instead of silently falling back to seeded demo data.
 */
export function loadServerConfig(
  rawEnv: Record<string, string | undefined> = process.env
): ServerConfig {
  const parsed = EnvSchema.safeParse({
    NODE_ENV: rawEnv.NODE_ENV,
    NEXT_PUBLIC_DATA_SOURCE_MODE: rawEnv.NEXT_PUBLIC_DATA_SOURCE_MODE,
    NEXT_PUBLIC_SUPABASE_URL: rawEnv.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: rawEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    SUPABASE_SERVICE_ROLE_KEY: rawEnv.SUPABASE_SERVICE_ROLE_KEY,
    LOG_LEVEL: rawEnv.LOG_LEVEL,
  });

  const issues: string[] = [];

  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      issues.push(`${issue.path.join(".") || "env"}: ${issue.message}`);
    }
    return {
      nodeEnv:
        rawEnv.NODE_ENV === "production" || rawEnv.NODE_ENV === "test"
          ? rawEnv.NODE_ENV
          : "development",
      appMode: rawEnv.NODE_ENV === "production" ? "production" : "demo",
      dataSourceMode: "demo",
      supabaseConfigured: false,
      supabaseUrl: null,
      supabaseAnonKey: null,
      hasServiceRoleKey: false,
      logLevel: "info",
      issues,
    };
  }

  const data = parsed.data;
  const supabaseUrl = data.NEXT_PUBLIC_SUPABASE_URL?.trim() || null;
  const supabaseAnonKey = data.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() || null;
  const hasServiceRoleKey = Boolean(data.SUPABASE_SERVICE_ROLE_KEY?.trim());
  const supabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

  if ((supabaseUrl && !supabaseAnonKey) || (!supabaseUrl && supabaseAnonKey)) {
    issues.push(
      "Incomplete Supabase config: both NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY must be set together."
    );
  }

  let dataSourceMode: DataSourceMode;
  if (data.NEXT_PUBLIC_DATA_SOURCE_MODE === "supabase") {
    dataSourceMode = "supabase";
    if (!supabaseConfigured) {
      issues.push(
        "DATA_SOURCE_MODE is set to 'supabase' but Supabase credentials are missing."
      );
    }
  } else if (data.NEXT_PUBLIC_DATA_SOURCE_MODE === "demo") {
    dataSourceMode = "demo";
  } else {
    dataSourceMode = supabaseConfigured ? "supabase" : "demo";
  }

  const appMode: AppMode =
    data.NODE_ENV === "production"
      ? dataSourceMode === "supabase"
        ? "production"
        : "demo"
      : dataSourceMode === "supabase"
      ? "development"
      : "demo";

  return {
    nodeEnv: data.NODE_ENV,
    appMode,
    dataSourceMode,
    supabaseConfigured,
    supabaseUrl,
    supabaseAnonKey,
    hasServiceRoleKey,
    logLevel: data.LOG_LEVEL,
    issues,
  };
}

/**
 * Returns a strict server-only Supabase service-role config.
 * Never expose this value to client components or API responses.
 */
export function getServiceRoleConfig(
  rawEnv: Record<string, string | undefined> = process.env
): { url: string; serviceRoleKey: string } {
  const url = rawEnv.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceRoleKey = rawEnv.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!url || !serviceRoleKey) {
    throw new Error(
      "Missing required server credentials: NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY."
    );
  }

  return { url, serviceRoleKey };
}
