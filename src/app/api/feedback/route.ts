import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const orderId = body.orderId ? Number(body.orderId) : null;
    const productId = Number(body.productId);
    const selectedSize = String(body.selectedSize || "M");
    const fitRating = String(body.fitRating || "Perfect Fit");
    const outcome = String(body.outcome || "Keep");
    const returnReason = String(
      body.returnReason || (outcome === "Keep" ? "None - Keeping It" : "Size Too Tight")
    );
    const comment = body.comment ? String(body.comment).trim() : "";

    if (!productId) {
      return NextResponse.json(
        { error: "productId is required." },
        { status: 400 }
      );
    }

    const db = getDb();
    const prod = db
      .prepare("SELECT id FROM products WHERE id = ?")
      .get(productId) as { id: number } | undefined;

    if (!prod) {
      return NextResponse.json(
        { error: "Product not found." },
        { status: 404 }
      );
    }

    const now = new Date().toISOString();
    const res = db
      .prepare(
        `INSERT INTO fit_feedback (
          order_id, product_id, selected_size, fit_rating, outcome, return_reason, comment, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        orderId,
        productId,
        selectedSize,
        fitRating,
        outcome,
        returnReason,
        comment,
        now
      );

    return NextResponse.json(
      {
        feedback: {
          id: Number(res.lastInsertRowid),
          orderId,
          productId,
          selectedSize,
          fitRating,
          outcome,
          returnReason,
          comment,
          createdAt: now,
        },
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Failed to record fit feedback." },
      { status: 400 }
    );
  }
}
