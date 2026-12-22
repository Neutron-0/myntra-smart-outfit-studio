import { NextRequest, connection } from "next/server";
import { apiSuccess, getRequestId } from "@/lib/api/response";
import { loadServerConfig } from "@/lib/configuration/env";

export async function GET(req: NextRequest) {
  await connection();
  const requestId = getRequestId(req);
  const config = loadServerConfig();

  const healthy =
    config.dataSourceMode === "demo" || config.supabaseConfigured;

  return apiSuccess(
    {
      status: healthy ? "ok" : "degraded",
      mode: config.appMode,
      dataSource: config.dataSourceMode,
      supabaseConfigured: config.supabaseConfigured,
      hasServiceRoleKey: config.hasServiceRoleKey,
      issues: config.issues,
      timestamp: new Date().toISOString(),
    },
    {
      status: healthy ? 200 : 503,
      requestId,
      source: config.dataSourceMode,
    }
  );
}
