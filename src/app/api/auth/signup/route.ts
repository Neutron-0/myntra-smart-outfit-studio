import { NextRequest } from "next/server";
import { apiError, apiSuccess, getRequestId } from "@/lib/api/response";
import { logger } from "@/lib/observability/logger";
import {
  createSupabaseServerClient,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import { SignupSchema } from "@/lib/validation";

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
    const parsed = SignupSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Invalid signup payload.", {
        details: parsed.error.issues,
        requestId,
      });
    }

    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        data: { display_name: parsed.data.displayName ?? null },
      },
    });

    if (error) {
      logger.warn("api.auth.signup_failed", { reason: error.message }, requestId);
      return apiError("BAD_REQUEST", error.message, { requestId });
    }

    if (data.user) {
      const { error: profileErr } = await supabase.from("profiles").upsert({
        id: data.user.id,
        display_name: parsed.data.displayName ?? null,
      });
      if (profileErr) {
        logger.warn(
          "api.auth.profile_upsert_failed",
          { userId: data.user.id, error: profileErr.message },
          requestId
        );
      }
    }

    return apiSuccess(
      {
        user: data.user ? { id: data.user.id, email: data.user.email } : null,
        sessionActive: Boolean(data.session),
      },
      { status: 201, requestId, source: "supabase" }
    );
  } catch (err) {
    logger.error(
      "api.auth.signup_error",
      { error: err instanceof Error ? err.message : "unknown" },
      requestId
    );
    return apiError("BAD_REQUEST", "Unable to process signup request.", {
      requestId,
    });
  }
}
