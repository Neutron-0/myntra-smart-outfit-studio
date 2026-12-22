import { NextRequest, NextResponse } from "next/server";
import { queryPgOutfits } from "@/lib/pg-queries";
import {
  createSupabaseServerClient,
  isSupabaseConfigured,
} from "@/lib/supabase/server";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ shareCode: string }> }
) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "PostgreSQL is not configured." },
      { status: 503 }
    );
  }

  const { shareCode } = await context.params;
  const supabase = await createSupabaseServerClient();
  const [outfit] = await queryPgOutfits(supabase, shareCode);

  if (!outfit) {
    return NextResponse.json({ error: "Outfit not found." }, { status: 404 });
  }
  return NextResponse.json({ outfit });
}
