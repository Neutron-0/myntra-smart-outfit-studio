import { NextRequest } from "next/server";
import { apiError, apiSuccess, getRequestId } from "@/lib/api/response";
import { logger } from "@/lib/observability/logger";
import {
  createSupabaseServerClient,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import { LoginSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  const requestId = getRequestId(req);

  if (!isSupabaseConfigured()) {
    return apiError(
      "SERVICE_UNAVAILABLE",
      "Supabase Auth is not configured.",
      { requestId }
    );
  }

  try {
    const body = await req.json();
    const parsed = LoginSchema.safeParse(body);
    if (!parsed.success) {
      return apiError(
        "VALIDATION_ERROR",
        "Valid email and password are required.",
        { details: parsed.error.issues, requestId }
      );
    }

    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: parsed.data.email,
      password: parsed.data.password,
    });

    if (error) {
      logger.warn("api.auth.login_failed", { reason: "invalid_credentials" }, requestId);
      return apiError("UNAUTHORIZED", "Invalid email or password.", {
        requestId,
      });
    }

    logger.info("api.auth.login_succeeded", { userId: data.user.id }, requestId);
    return apiSuccess(
      { user: { id: data.user.id, email: data.user.email } },
      { requestId, source: "supabase" }
    );
  } catch (err) {
    logger.error(
      "api.auth.login_error",
      { error: err instanceof Error ? err.message : "unknown" },
      requestId
    );
    return apiError("BAD_REQUEST", "Unable to sign in.", { requestId });
  }
}
