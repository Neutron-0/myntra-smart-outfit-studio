import { NextRequest, NextResponse, connection } from "next/server";
import { queryPgUserOrders } from "@/lib/pg-queries";
import {
  createSupabaseServerClient,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import { CheckoutOrderRequestSchema } from "@/lib/validation";

export async function GET() {
  await connection();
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
        { error: "Authentication required to view orders." },
        { status: 401 }
      );
    }

    const orders = await queryPgUserOrders(supabase);
    return NextResponse.json({ orders });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load orders." },
      { status: 500 }
    );
  }
}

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
        { error: "Authentication required to place an order." },
        { status: 401 }
      );
    }

    const body = await req.json();
    const parsed = CheckoutOrderRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid checkout payload.", details: parsed.error.issues },
        { status: 400 }
      );
    }

    const { data: orderId, error: rpcError } = await supabase.rpc(
      "place_order_tx",
      {
        p_customer_name: parsed.data.customerName,
        p_customer_email: parsed.data.customerEmail,
        p_address_summary: parsed.data.addressSummary,
        p_coupon_code: parsed.data.couponCode ?? null,
        p_items: parsed.data.items,
        p_pincode: parsed.data.pincode ?? null,
        p_delivery_method: parsed.data.deliveryMethod ?? "standard",
      }
    );

    if (rpcError || !orderId) {
      return NextResponse.json(
        { error: rpcError?.message ?? "Order transaction failed." },
        { status: 400 }
      );
    }

    const orders = await queryPgUserOrders(supabase);
    const createdOrder = orders.find((o) => o.id === String(orderId));

    return NextResponse.json({ order: createdOrder }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Unable to place order." },
      { status: 400 }
    );
  }
}
