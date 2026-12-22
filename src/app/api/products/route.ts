import { NextRequest, NextResponse, connection } from "next/server";
import { queryPgProducts } from "@/lib/pg-queries";
import {
  createSupabaseServerClient,
  isSupabaseConfigured,
} from "@/lib/supabase/server";

export async function GET(req: NextRequest) {
  await connection();
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      {
        error:
          "PostgreSQL catalogue is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.",
      },
      { status: 503 }
    );
  }

  try {
    const { searchParams } = new URL(req.url);
    const supabase = await createSupabaseServerClient();
    const products = await queryPgProducts(supabase, {
      category: searchParams.get("category"),
      occasion: searchParams.get("occasion"),
      minPrice: searchParams.get("minPrice")
        ? Number(searchParams.get("minPrice"))
        : null,
      maxPrice: searchParams.get("maxPrice")
        ? Number(searchParams.get("maxPrice"))
        : null,
      size: searchParams.get("size"),
      q: searchParams.get("q"),
      sort: searchParams.get("sort"),
    });

    return NextResponse.json({ products, count: products.length });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load products." },
      { status: 500 }
    );
  }
}
