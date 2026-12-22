import { NextRequest } from "next/server";
import { apiError, apiSuccess, getRequestId } from "@/lib/api/response";
import { logger } from "@/lib/observability/logger";
import {
  createSupabaseServerClient,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import { FitFeedbackRequestSchema } from "@/lib/validation";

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
        "Authentication required to submit fit feedback.",
        { requestId }
      );
    }

    const body = await req.json();
    const parsed = FitFeedbackRequestSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Invalid feedback payload.", {
        details: parsed.error.issues,
        requestId,
      });
    }

    // Verify order item belongs to user's order and matches product/variant
    const { data: orderItem, error: itemErr } = await supabase
      .from("order_items")
      .select("id, order_id, product_id, variant_id, orders!inner(user_id)")
      .eq("id", parsed.data.orderItemId)
      .eq("order_id", parsed.data.orderId)
      .maybeSingle();

    if (itemErr || !orderItem) {
      return apiError("NOT_FOUND", "Purchased order item not found.", {
        requestId,
      });
    }

    const oi = orderItem as {
      product_id?: string;
      variant_id?: string;
      orders?: { user_id?: string } | Array<{ user_id?: string }>;
    };
    const orderOwnerId = Array.isArray(oi.orders)
      ? oi.orders[0]?.user_id
      : oi.orders?.user_id;

    if (orderOwnerId && orderOwnerId !== user.id) {
      return apiError(
        "FORBIDDEN",
        "You cannot submit fit feedback for another user's order.",
        { requestId }
      );
    }

    if (
      (oi.product_id && oi.product_id !== parsed.data.productId) ||
      (oi.variant_id && oi.variant_id !== parsed.data.variantId)
    ) {
      return apiError(
        "FORBIDDEN",
        "Feedback product or variant does not match the purchased order item.",
        { requestId }
      );
    }

    const { data: inserted, error: insertErr } = await supabase
      .from("fit_feedback")
      .insert({
        order_id: parsed.data.orderId,
        order_item_id: parsed.data.orderItemId,
        user_id: user.id,
        product_id: parsed.data.productId,
        variant_id: parsed.data.variantId,
        selected_size: parsed.data.selectedSize,
        fit_rating: parsed.data.fitRating,
        outcome: parsed.data.outcome,
        return_reason:
          parsed.data.outcome === "Keep"
            ? "None - Keeping It"
            : parsed.data.returnReason,
        comment: parsed.data.comment,
      })
      .select("*")
      .single();

    if (insertErr) {
      if (insertErr.code === "23505") {
        return apiError(
          "CONFLICT",
          "Fit feedback has already been submitted for this item.",
          { requestId }
        );
      }
      logger.warn(
        "api.feedback.insert_failed",
        { code: insertErr.code, userId: user.id },
        requestId
      );
      return apiError("BAD_REQUEST", "Failed to record fit feedback.", {
        requestId,
      });
    }

    return apiSuccess(
      { feedback: inserted },
      { status: 201, requestId, source: "supabase" }
    );
  } catch (err) {
    logger.error(
      "api.feedback.post_failed",
      { error: err instanceof Error ? err.message : "unknown" },
      requestId
    );
    return apiError("BAD_REQUEST", "Failed to record fit feedback.", {
      requestId,
    });
  }
}
