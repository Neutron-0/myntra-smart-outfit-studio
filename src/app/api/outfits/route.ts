import { NextRequest, connection } from "next/server";
import { apiError, apiSuccess, getRequestId } from "@/lib/api/response";
import { logger } from "@/lib/observability/logger";
import {
  createSupabaseServerClient,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import { CreateOutfitRequestSchema } from "@/lib/validation";
import { SupabaseOutfitRepository } from "@/modules/outfits/repositories/supabase-outfit-repository";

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
    const repo = new SupabaseOutfitRepository(supabase);
    const outfits = await repo.listOutfits();
    return apiSuccess({ outfits }, { requestId, source: "supabase" });
  } catch (err) {
    logger.error(
      "api.outfits.get_failed",
      { error: err instanceof Error ? err.message : "unknown" },
      requestId
    );
    return apiError("INTERNAL_ERROR", "Failed to fetch outfits.", {
      requestId,
    });
  }
}

export async function POST(req: NextRequest) {
  const requestId = getRequestId(req);

  if (!isSupabaseConfigured()) {
    return apiError("SERVICE_UNAVAILABLE", "PostgreSQL is not configured.", {
      requestId,
    });
  }

  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return apiError(
        "UNAUTHORIZED",
        "Authentication required to save an outfit.",
        { requestId }
      );
    }

    const body = await req.json();
    const parsed = CreateOutfitRequestSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Invalid outfit payload.", {
        details: parsed.error.issues,
        requestId,
      });
    }

    const repo = new SupabaseOutfitRepository(supabase);
    const created = await repo.saveOutfit(user.id, parsed.data);

    return apiSuccess(
      { outfit: created },
      { status: 201, requestId, source: "supabase" }
    );
  } catch (err) {
    logger.error(
      "api.outfits.post_failed",
      { error: err instanceof Error ? err.message : "unknown" },
      requestId
    );
    return apiError(
      "BAD_REQUEST",
      "Failed to save outfit. Verify all selected products exist.",
      { requestId }
    );
  }
}
