import { NextRequest } from "next/server";
import { apiError, apiSuccess, getRequestId } from "@/lib/api/response";
import { logger } from "@/lib/observability/logger";
import { getPgProductFeedbackSkew } from "@/lib/pg-queries";
import { calculateSizeRecommendation } from "@/lib/size-advisor";
import {
  createSupabaseServerClient,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import type { GarmentFit, ProductVariant, SizeCode } from "@/lib/types";
import { SizeAdvisorRequestSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  const requestId = getRequestId(req);

  try {
    const body = await req.json();
    const parsed = SizeAdvisorRequestSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Invalid size advisor parameters.", {
        details: parsed.error.issues,
        requestId,
      });
    }

    const { heightCm, weightKg, preferredFit, productId, saveProfile } =
      parsed.data;

    let garmentFit: GarmentFit = "Regular";
    let feedbackSkew;
    let variants: ProductVariant[] | undefined;

    if (isSupabaseConfigured()) {
      const supabase = await createSupabaseServerClient();

      // Check authentication before product lookup when saveProfile is requested (PR #1 fix)
      if (saveProfile) {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!user) {
          return apiError(
            "UNAUTHORIZED",
            "Authentication required to save fit profile.",
            { requestId }
          );
        }
        const { error: upsertErr } = await supabase.from("fit_profiles").upsert(
          {
            user_id: user.id,
            height_cm: Math.round(heightCm),
            weight_kg: Math.round(weightKg),
            preferred_fit: preferredFit,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "user_id" }
        );
        if (upsertErr) {
          logger.error(
            "api.size_advisor.profile_upsert_failed",
            { userId: user.id, error: upsertErr.message },
            requestId
          );
          return apiError("INTERNAL_ERROR", "Failed to save fit profile.", {
            requestId,
          });
        }
      }

      if (productId) {
        const { data: prod, error: prodErr } = await supabase
          .from("products")
          .select("garment_fit, product_variants(*)")
          .eq("id", productId)
          .maybeSingle();

        if (prodErr) {
          logger.error(
            "api.size_advisor.product_lookup_failed",
            { productId, error: prodErr.message },
            requestId
          );
          return apiError(
            "INTERNAL_ERROR",
            "Failed to load product sizing data.",
            { requestId }
          );
        }

        if (!prod) {
          return apiError("NOT_FOUND", "Product not found.", { requestId });
        }

        garmentFit = prod.garment_fit as GarmentFit;
        const rawVariants = (
          prod as {
            product_variants?: Array<{
              id: string;
              size_code: SizeCode;
              availability_status: ProductVariant["availabilityStatus"];
              stock_qty: number | null;
              chest_cm: number | null;
              waist_cm: number | null;
              length_cm: number | null;
              shoulder_cm: number | null;
              size_chart_source: string | null;
            }>;
          }
        ).product_variants;
        if (Array.isArray(rawVariants) && rawVariants.length > 0) {
          variants = rawVariants.map((v) => ({
            id: v.id,
            sizeCode: v.size_code,
            availabilityStatus: v.availability_status,
            stockQty: v.stock_qty,
            chestCm: v.chest_cm,
            waistCm: v.waist_cm,
            lengthCm: v.length_cm,
            shoulderCm: v.shoulder_cm,
            sizeChartSource: v.size_chart_source,
          }));
        }
        feedbackSkew = await getPgProductFeedbackSkew(supabase, productId);
      }
    } else if (saveProfile) {
      return apiError(
        "SERVICE_UNAVAILABLE",
        "Saving fit profiles requires a configured Supabase backend.",
        { requestId }
      );
    }

    const advice = calculateSizeRecommendation(
      { heightCm, weightKg, preferredFit },
      garmentFit,
      feedbackSkew,
      variants
    );

    return apiSuccess(advice, {
      requestId,
      source: isSupabaseConfigured() ? "supabase" : "demo",
    });
  } catch (err) {
    logger.error(
      "api.size_advisor.post_failed",
      { error: err instanceof Error ? err.message : "unknown" },
      requestId
    );
    return apiError("BAD_REQUEST", "Invalid request payload.", { requestId });
  }
}
