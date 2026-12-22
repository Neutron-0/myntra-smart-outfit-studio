import { NextRequest, connection } from "next/server";
import { apiError, apiSuccess, getRequestId } from "@/lib/api/response";
import { logger } from "@/lib/observability/logger";
import {
  createSupabaseServerClient,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import { SupabaseOutfitRepository } from "@/modules/outfits/repositories/supabase-outfit-repository";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ shareCode: string }> }
) {
  await connection();
  const requestId = getRequestId(req);

  if (!isSupabaseConfigured()) {
    return apiError("SERVICE_UNAVAILABLE", "PostgreSQL is not configured.", {
      requestId,
    });
  }

  try {
    const { shareCode } = await context.params;
    const supabase = await createSupabaseServerClient();
    const repo = new SupabaseOutfitRepository(supabase);
    const outfit = await repo.getByShareCode(shareCode);

    if (!outfit) {
      return apiError("NOT_FOUND", "Outfit not found.", { requestId });
    }
    return apiSuccess({ outfit }, { requestId, source: "supabase" });
  } catch (err) {
    logger.error(
      "api.outfits.share_lookup_failed",
      { error: err instanceof Error ? err.message : "unknown" },
      requestId
    );
    return apiError("INTERNAL_ERROR", "Failed to load shared outfit.", {
      requestId,
    });
  }
}
