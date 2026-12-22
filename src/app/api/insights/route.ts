import { NextResponse, connection } from "next/server";
import { queryPgInsights } from "@/lib/pg-queries";
import {
  createSupabaseServerClient,
  isSupabaseConfigured,
} from "@/lib/supabase/server";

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
    const insights = await queryPgInsights(supabase);
    return NextResponse.json(insights);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load insights." },
      { status: 500 }
    );
  }
}
