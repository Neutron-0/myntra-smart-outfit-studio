import { NextRequest } from "next/server";
import { apiError, apiSuccess, getRequestId } from "@/lib/api/response";
import { logger } from "@/lib/observability/logger";
import {
  createSupabaseServerClient,
  isSupabaseConfigured,
} from "@/lib/supabase/server";

export async function POST(req?: NextRequest) {
  const requestId = getRequestId(req);

  if (!isSupabaseConfigured()) {
    return apiError(
      "SERVICE_UNAVAILABLE",
      "Supabase Auth is not configured.",
      { requestId }
    );
  }

  try {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.signOut();
    if (error) {
      logger.error("api.auth.logout_failed", { error: error.message }, requestId);
      return apiError("INTERNAL_ERROR", "Unable to sign out.", { requestId });
    }
    return apiSuccess({ signedOut: true }, { requestId, source: "supabase" });
  } catch (err) {
    logger.error(
      "api.auth.logout_error",
      { error: err instanceof Error ? err.message : "unknown" },
      requestId
    );
    return apiError("INTERNAL_ERROR", "Unable to sign out.", { requestId });
  }
}
