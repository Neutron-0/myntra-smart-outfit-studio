import { NextRequest, connection } from "next/server";
import { apiError, apiSuccess, getRequestId } from "@/lib/api/response";
import { logger } from "@/lib/observability/logger";
import {
  createSupabaseServerClient,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import { SupabaseInsightsRepository } from "@/modules/analytics/repositories/supabase-insights-repository";

export async function GET(req?: NextRequest) {
  await connection();
  const requestId = getRequestId(req);

  if (!isSupabaseConfigured()) {
    return apiError("SERVICE_UNAVAILABLE", "PostgreSQL is not configured.", {
      requestId,
    });
  }

  try {
    const supabase = await createSupabaseServerClient();
    const repo = new SupabaseInsightsRepository(supabase);
    const insights = await repo.getStoreInsights();
    return apiSuccess(insights, { requestId, source: "supabase" });
  } catch (err) {
    logger.error(
      "api.insights.get_failed",
      { error: err instanceof Error ? err.message : "unknown" },
      requestId
    );
    return apiError("INTERNAL_ERROR", "Failed to load insights.", {
      requestId,
    });
  }
}
