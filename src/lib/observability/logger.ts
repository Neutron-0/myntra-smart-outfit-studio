export type LogLevel = "debug" | "info" | "warn" | "error";

const LEVEL_PRIORITY: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

const REDACTED_KEYS = new Set([
  "password",
  "token",
  "authorization",
  "cookie",
  "access_token",
  "refresh_token",
  "service_role_key",
  "supabase_service_role_key",
  "anonkey",
  "email",
  "customeremail",
  "addresssummary",
  "address_summary",
  "apikey",
]);

function redactValue(value: unknown, depth = 0): unknown {
  if (depth > 4 || value === null || value === undefined) return value;
  if (Array.isArray(value)) {
    return value.map((item) => redactValue(item, depth + 1));
  }
  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (REDACTED_KEYS.has(k.toLowerCase())) {
        out[k] = "[REDACTED]";
      } else {
        out[k] = redactValue(v, depth + 1);
      }
    }
    return out;
  }
  return value;
}

function shouldLog(level: LogLevel): boolean {
  if (process.env.NODE_ENV === "test") return false;
  const configured = (process.env.LOG_LEVEL ?? "info").toLowerCase() as LogLevel;
  const minPriority = LEVEL_PRIORITY[configured] ?? LEVEL_PRIORITY.info;
  return LEVEL_PRIORITY[level] >= minPriority;
}

export interface LogEntry {
  timestamp: string;
  level: LogLevel;
  event: string;
  requestId?: string;
  meta?: Record<string, unknown>;
}

export function logEvent(
  level: LogLevel,
  event: string,
  meta?: Record<string, unknown>,
  requestId?: string
): void {
  if (!shouldLog(level)) return;

  const entry: LogEntry = {
    timestamp: new Date().toISOString(),
    level,
    event,
    ...(requestId ? { requestId } : {}),
    ...(meta ? { meta: redactValue(meta) as Record<string, unknown> } : {}),
  };

  const serialized = JSON.stringify(entry);
  if (level === "error") {
    console.error(serialized);
  } else if (level === "warn") {
    console.warn(serialized);
  } else {
    console.log(serialized);
  }
}

export const logger = {
  debug: (event: string, meta?: Record<string, unknown>, requestId?: string) =>
    logEvent("debug", event, meta, requestId),
  info: (event: string, meta?: Record<string, unknown>, requestId?: string) =>
    logEvent("info", event, meta, requestId),
  warn: (event: string, meta?: Record<string, unknown>, requestId?: string) =>
    logEvent("warn", event, meta, requestId),
  error: (event: string, meta?: Record<string, unknown>, requestId?: string) =>
    logEvent("error", event, meta, requestId),
};
