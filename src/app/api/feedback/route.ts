import { NextRequest, NextResponse } from "next/server";
import {
  createSupabaseServerClient,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import { FitFeedbackRequestSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "PostgreSQL is not configured." },
      { status: 503 }
    );
  }

  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: "Authentication required to submit fit feedback." },
        { status: 401 }
      );
    }

    const body = await req.json();
    const parsed = FitFeedbackRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid feedback payload.", details: parsed.error.issues },
        { status: 400 }
      );
    }

    // Verify order item belongs to user's order
    const { data: orderItem, error: itemErr } = await supabase
      .from("order_items")
      .select("id, order_id, orders!inner(user_id)")
      .eq("id", parsed.data.orderItemId)
      .eq("order_id", parsed.data.orderId)
      .maybeSingle();

    if (itemErr || !orderItem) {
      return NextResponse.json(
        { error: "Purchased order item not found." },
        { status: 404 }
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
        return NextResponse.json(
          { error: "Fit feedback has already been submitted for this item." },
          { status: 409 }
        );
      }
      return NextResponse.json(
        { error: "Failed to record fit feedback." },
        { status: 400 }
      );
    }

    return NextResponse.json({ feedback: inserted }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to record fit feedback." },
      { status: 400 }
    );
  }
}
