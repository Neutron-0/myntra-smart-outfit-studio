import { NextRequest, NextResponse } from "next/server";
import { calculateShippingQuote } from "@/lib/shipping";
import type { DeliveryMethod } from "@/lib/types";
import { ShippingQuoteRequestSchema } from "@/lib/validation";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const pincode = searchParams.get("pincode") ?? "";
  const subtotalParam = Number(searchParams.get("subtotalPaise") ?? 0);
  const rawMethod = searchParams.get("deliveryMethod") ?? "standard";

  const parsed = ShippingQuoteRequestSchema.safeParse({
    pincode,
    subtotalPaise: Number.isFinite(subtotalParam) ? Math.round(subtotalParam) : -1,
    deliveryMethod: rawMethod,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid shipping quote parameters.", details: parsed.error.issues },
      { status: 400 }
    );
  }

  const quote = calculateShippingQuote({
    pincode: parsed.data.pincode,
    subtotalPaise: parsed.data.subtotalPaise,
    deliveryMethod: parsed.data.deliveryMethod as DeliveryMethod,
  });

  return NextResponse.json(quote);
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = ShippingQuoteRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid shipping quote payload.", details: parsed.error.issues },
        { status: 400 }
      );
    }

    const quote = calculateShippingQuote({
      pincode: parsed.data.pincode,
      subtotalPaise: parsed.data.subtotalPaise,
      deliveryMethod: parsed.data.deliveryMethod as DeliveryMethod,
    });

    return NextResponse.json(quote);
  } catch {
    return NextResponse.json(
      { error: "Unable to parse shipping request." },
      { status: 400 }
    );
  }
}
