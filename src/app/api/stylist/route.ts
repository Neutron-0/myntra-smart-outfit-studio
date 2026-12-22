import { NextRequest, NextResponse } from "next/server";
import { queryPgProducts } from "@/lib/pg-queries";
import { generateStylistRecommendations } from "@/lib/stylist";
import {
  createSupabaseServerClient,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import { StylistRequestSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "PostgreSQL is not configured." },
      { status: 503 }
    );
  }

  try {
    const body = await req.json();
    const parsed = StylistRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid stylist request.", details: parsed.error.issues },
        { status: 400 }
      );
    }

    const supabase = await createSupabaseServerClient();
    const products = await queryPgProducts(supabase);
    const result = generateStylistRecommendations(
      parsed.data.query,
      products,
      parsed.data.fitProfile ?? null
    );

    return NextResponse.json({
      engine: "deterministic-compatibility-v1",
      ...result,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to generate outfit recommendations." },
      { status: 400 }
    );
  }
}
