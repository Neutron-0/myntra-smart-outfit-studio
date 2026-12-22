import { NextRequest, connection } from "next/server";
import { apiError, apiSuccess, getRequestId } from "@/lib/api/response";
import { logger } from "@/lib/observability/logger";
import {
  createSupabaseServerClient,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import { ProductQuerySchema } from "@/lib/validation";
import { SupabaseProductRepository } from "@/modules/catalogue/repositories/supabase-product-repository";

export async function GET(req: NextRequest) {
  await connection();
  const requestId = getRequestId(req);

  if (!isSupabaseConfigured()) {
    return apiError(
      "SERVICE_UNAVAILABLE",
      "PostgreSQL catalogue is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.",
      { requestId }
    );
  }

  try {
    const { searchParams } = new URL(req.url);
    const rawParams = Object.fromEntries(searchParams.entries());
    const parsed = ProductQuerySchema.safeParse(rawParams);

    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Invalid product query parameters.", {
        details: parsed.error.issues,
        requestId,
      });
    }

    const supabase = await createSupabaseServerClient();
    const repo = new SupabaseProductRepository(supabase);
    const result = await repo.listProducts(parsed.data);

    return apiSuccess(
      { products: result.items, count: result.items.length },
      {
        requestId,
        source: "supabase",
        pagination: {
          total: result.total,
          limit: result.limit,
          offset: result.offset,
          hasMore: result.hasMore,
        },
      }
    );
  } catch (err) {
    logger.error(
      "api.products.get_failed",
      { error: err instanceof Error ? err.message : "unknown" },
      requestId
    );
    return apiError("INTERNAL_ERROR", "Failed to load products.", {
      requestId,
    });
  }
}
