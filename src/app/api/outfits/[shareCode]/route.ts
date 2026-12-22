import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { hydrateOutfit } from "@/lib/queries";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ shareCode: string }> }
) {
  const { shareCode } = await context.params;
  const db = getDb();
  const row = db
    .prepare("SELECT * FROM outfits WHERE share_code = ?")
    .get(shareCode) as Record<string, unknown> | undefined;

  if (!row) {
    return NextResponse.json({ error: "Outfit not found." }, { status: 404 });
  }
  return NextResponse.json({ outfit: hydrateOutfit(db, row) });
}

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ shareCode: string }> }
) {
  const { shareCode } = await context.params;
  const db = getDb();
  const row = db
    .prepare("SELECT * FROM outfits WHERE share_code = ?")
    .get(shareCode) as Record<string, unknown> | undefined;

  if (!row) {
    return NextResponse.json({ error: "Outfit not found." }, { status: 404 });
  }

  db.prepare(
    "UPDATE outfits SET saves_count = saves_count + 1 WHERE share_code = ?"
  ).run(shareCode);

  const updated = db
    .prepare("SELECT * FROM outfits WHERE share_code = ?")
    .get(shareCode) as Record<string, unknown>;

  return NextResponse.json({ outfit: hydrateOutfit(db, updated) });
}
