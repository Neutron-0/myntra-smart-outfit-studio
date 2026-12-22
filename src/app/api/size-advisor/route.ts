import { NextRequest, NextResponse } from "next/server";
import { getDb, mapProductRow } from "@/lib/db";
import { getProductFeedbackSkew } from "@/lib/queries";
import { calculateSizeRecommendation } from "@/lib/size-advisor";
import type { FitProfile, GarmentFit, PreferredFit } from "@/lib/types";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const heightCm = Number(body.heightCm);
    const weightKg = Number(body.weightKg);
    const preferredFit = (body.preferredFit ?? "Regular") as PreferredFit;
    const productId = body.productId ? Number(body.productId) : null;
    const sessionId = body.sessionId ? String(body.sessionId) : null;

    if (!heightCm || !weightKg || heightCm < 100 || weightKg < 25) {
      return NextResponse.json(
        { error: "Please provide valid height (cm) and weight (kg)." },
        { status: 400 }
      );
    }

    const db = getDb();
    let garmentFit: GarmentFit = "Regular";
    let feedbackSkew;

    if (productId) {
      const row = db
        .prepare("SELECT * FROM products WHERE id = ?")
        .get(productId) as Record<string, unknown> | undefined;
      if (row) {
        garmentFit = mapProductRow(row).garmentFit;
        feedbackSkew = getProductFeedbackSkew(db, productId);
      }
    }

    const profile: FitProfile = { heightCm, weightKg, preferredFit };
    const advice = calculateSizeRecommendation(profile, garmentFit, feedbackSkew);

    if (sessionId) {
      db.prepare(
        `INSERT INTO fit_profiles (session_id, height_cm, weight_kg, preferred_fit, recommended_size, updated_at)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(session_id) DO UPDATE SET
           height_cm = excluded.height_cm,
           weight_kg = excluded.weight_kg,
           preferred_fit = excluded.preferred_fit,
           recommended_size = excluded.recommended_size,
           updated_at = excluded.updated_at`
      ).run(
        sessionId,
        heightCm,
        weightKg,
        preferredFit,
        advice.recommendedSize,
        new Date().toISOString()
      );
    }

    return NextResponse.json(advice);
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 }
    );
  }
}
