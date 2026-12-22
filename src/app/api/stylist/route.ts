import { NextRequest } from "next/server";
import { apiError, apiSuccess, getRequestId } from "@/lib/api/response";
import { logger } from "@/lib/observability/logger";
import { queryPgProducts } from "@/lib/pg-queries";
import { generateStylistRecommendations } from "@/lib/stylist";
import {
  createSupabaseServerClient,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import { StylistRequestSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  const requestId = getRequestId(req);

  if (!isSupabaseConfigured()) {
    return apiError("SERVICE_UNAVAILABLE", "PostgreSQL is not configured.", {
      requestId,
    });
  }

  try {
    const body = await req.json();
    const parsed = StylistRequestSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Invalid stylist request.", {
        details: parsed.error.issues,
        requestId,
      });
    }

    const supabase = await createSupabaseServerClient();
    const products = await queryPgProducts(supabase);
    const result = generateStylistRecommendations(
      parsed.data.query,
      products,
      parsed.data.fitProfile ?? null
    );

    return apiSuccess(
      {
        engine: "deterministic-compatibility-v1",
        ...result,
      },
      { requestId, source: "supabase" }
    );
  } catch (err) {
    logger.error(
      "api.stylist.post_failed",
      { error: err instanceof Error ? err.message : "unknown" },
      requestId
    );
    return apiError(
      "BAD_REQUEST",
      "Unable to generate outfit recommendations.",
      { requestId }
    );
  }
}
