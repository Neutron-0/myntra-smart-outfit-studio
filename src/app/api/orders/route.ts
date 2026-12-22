import { NextRequest, connection } from "next/server";
import { apiError, apiSuccess, getRequestId } from "@/lib/api/response";
import { logger } from "@/lib/observability/logger";
import {
  createSupabaseServerClient,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import { CheckoutOrderRequestSchema } from "@/lib/validation";
import { SupabaseOrderRepository } from "@/modules/commerce/repositories/supabase-order-repository";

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
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return apiError(
        "UNAUTHORIZED",
        "Authentication required to view orders.",
        { requestId }
      );
    }

    const repo = new SupabaseOrderRepository(supabase);
    const orders = await repo.listUserOrders();
    return apiSuccess({ orders }, { requestId, source: "supabase" });
  } catch (err) {
    logger.error(
      "api.orders.get_failed",
      { error: err instanceof Error ? err.message : "unknown" },
      requestId
    );
    return apiError("INTERNAL_ERROR", "Failed to load orders.", { requestId });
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
        "Authentication required to place an order.",
        { requestId }
      );
    }

    const body = await req.json();
    const parsed = CheckoutOrderRequestSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Invalid checkout payload.", {
        details: parsed.error.issues,
        requestId,
      });
    }

    const repo = new SupabaseOrderRepository(supabase);
    const createdOrder = await repo.placeOrder({
      customerName: parsed.data.customerName,
      customerEmail: parsed.data.customerEmail,
      addressSummary: parsed.data.addressSummary,
      pincode: parsed.data.pincode ?? null,
      deliveryMethod: parsed.data.deliveryMethod ?? "standard",
      couponCode: parsed.data.couponCode ?? null,
      idempotencyKey: parsed.data.idempotencyKey ?? null,
      items: parsed.data.items,
    });

    logger.info(
      "api.orders.created",
      { orderId: createdOrder.id, userId: user.id },
      requestId
    );

    return apiSuccess(
      { order: createdOrder },
      { status: 201, requestId, source: "supabase" }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unable to place order.";
    logger.warn("api.orders.checkout_rejected", { reason: message }, requestId);
    return apiError("BAD_REQUEST", message, { requestId });
  }
}
