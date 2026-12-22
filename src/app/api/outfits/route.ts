import crypto from "node:crypto";
import { NextRequest, NextResponse, connection } from "next/server";
import { queryPgOutfits } from "@/lib/pg-queries";
import {
  createSupabaseServerClient,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import { CreateOutfitRequestSchema } from "@/lib/validation";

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
    const outfits = await queryPgOutfits(supabase);
    return NextResponse.json({ outfits });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to fetch outfits." },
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
        { error: "Authentication required to save an outfit." },
        { status: 401 }
      );
    }

    const body = await req.json();
    const parsed = CreateOutfitRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid outfit payload.", details: parsed.error.issues },
        { status: 400 }
      );
    }

    const shareCode = `MYN-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
    const { data: outfitRow, error: outfitErr } = await supabase
      .from("outfits")
      .insert({
        share_code: shareCode,
        owner_id: user.id,
        title: parsed.data.title,
        occasion: parsed.data.occasion,
        is_public: parsed.data.isPublic,
        saves_count: 1,
      })
      .select("id")
      .single();

    if (outfitErr || !outfitRow) {
      return NextResponse.json(
        { error: "Failed to save outfit." },
        { status: 500 }
      );
    }

    const slots: Array<{
      slot: "top" | "bottom" | "footwear" | "accessory";
      productId: string | null | undefined;
    }> = [
      { slot: "top", productId: parsed.data.items.topId },
      { slot: "bottom", productId: parsed.data.items.bottomId },
      { slot: "footwear", productId: parsed.data.items.footwearId },
      { slot: "accessory", productId: parsed.data.items.accessoryId },
    ];

    const itemRows = slots
      .filter((s): s is { slot: typeof s.slot; productId: string } =>
        Boolean(s.productId)
      )
      .map((s) => ({
        outfit_id: outfitRow.id,
        product_id: s.productId,
        slot: s.slot,
      }));

    const { error: itemsErr } = await supabase
      .from("outfit_items")
      .insert(itemRows);

    if (itemsErr) {
      await supabase.from("outfits").delete().eq("id", outfitRow.id);
      return NextResponse.json(
        { error: "One or more selected products do not exist." },
        { status: 400 }
      );
    }

    const [created] = await queryPgOutfits(supabase, shareCode);
    return NextResponse.json({ outfit: created }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to save outfit." },
      { status: 400 }
    );
  }
}
