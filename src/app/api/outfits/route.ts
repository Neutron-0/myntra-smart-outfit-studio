import crypto from "node:crypto";
import { NextRequest, NextResponse, connection } from "next/server";
import { getDb } from "@/lib/db";
import { hydrateOutfit } from "@/lib/queries";
import type { Occasion } from "@/lib/types";

export async function GET() {
  await connection();
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM outfits ORDER BY saves_count DESC, id DESC")
    .all() as Record<string, unknown>[];
  const outfits = rows.map((r) => hydrateOutfit(db, r));
  return NextResponse.json({ outfits });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const title = String(body.title || "Custom Myntra Look").trim();
    const occasion = (body.occasion || "Casual") as Occasion;
    const creatorName = String(body.creatorName || "Style Insider").trim();
    const topId = body.topId ? Number(body.topId) : null;
    const bottomId = body.bottomId ? Number(body.bottomId) : null;
    const footwearId = body.footwearId ? Number(body.footwearId) : null;
    const accessoryId = body.accessoryId ? Number(body.accessoryId) : null;

    const selectedIds = [topId, bottomId, footwearId, accessoryId].filter(
      (id): id is number => id !== null && !Number.isNaN(id)
    );

    if (selectedIds.length < 2) {
      return NextResponse.json(
        { error: "Select at least 2 items to save an outfit." },
        { status: 400 }
      );
    }

    const db = getDb();
    let totalPrice = 0;
    for (const id of selectedIds) {
      const p = db
        .prepare("SELECT price FROM products WHERE id = ?")
        .get(id) as { price: number } | undefined;
      if (!p) {
        return NextResponse.json(
          { error: `Product id ${id} not found.` },
          { status: 404 }
        );
      }
      totalPrice += p.price;
    }

    const shareCode = `MYN-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
    const now = new Date().toISOString();

    const res = db
      .prepare(
        `INSERT INTO outfits (
          share_code, title, occasion, creator_name, top_id, bottom_id,
          footwear_id, accessory_id, total_price, saves_count, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        shareCode,
        title,
        occasion,
        creatorName,
        topId,
        bottomId,
        footwearId,
        accessoryId,
        totalPrice,
        1,
        now
      );

    const createdRow = db
      .prepare("SELECT * FROM outfits WHERE id = ?")
      .get(Number(res.lastInsertRowid)) as Record<string, unknown>;
    const outfit = hydrateOutfit(db, createdRow);

    return NextResponse.json({ outfit }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to save outfit." },
      { status: 400 }
    );
  }
}
