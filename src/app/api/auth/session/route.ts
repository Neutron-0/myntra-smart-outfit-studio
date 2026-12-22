import { NextRequest, connection } from "next/server";
import { apiError, apiSuccess, getRequestId } from "@/lib/api/response";
import { logger } from "@/lib/observability/logger";
import {
  createSupabaseServerClient,
  isSupabaseConfigured,
} from "@/lib/supabase/server";

export async function GET(req?: NextRequest) {
  await connection();
  const requestId = getRequestId(req);

  if (!isSupabaseConfigured()) {
    return apiError(
      "SERVICE_UNAVAILABLE",
      "Supabase environment variables are not configured.",
      { requestId }
    );
  }

  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return apiSuccess(
        { configured: true, user: null, profile: null, fitProfile: null },
        { requestId, source: "supabase" }
      );
    }

    const [{ data: profile }, { data: fitProfile }] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
      supabase
        .from("fit_profiles")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle(),
    ]);

    return apiSuccess(
      {
        configured: true,
        user: { id: user.id, email: user.email },
        profile: profile ?? null,
        fitProfile: fitProfile ?? null,
      },
      { requestId, source: "supabase" }
    );
  } catch (err) {
    logger.error(
      "api.auth.session_failed",
      { error: err instanceof Error ? err.message : "unknown" },
      requestId
    );
    return apiError("INTERNAL_ERROR", "Unable to verify session.", {
      requestId,
    });
  }
}
