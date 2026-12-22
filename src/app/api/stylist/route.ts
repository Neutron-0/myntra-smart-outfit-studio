import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { queryProducts } from "@/lib/queries";
import { generateStylistRecommendations } from "@/lib/stylist";
import type { FitProfile } from "@/lib/types";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const query = String(body.query || "casual weekend look");
    const fitProfile = (body.fitProfile ?? null) as FitProfile | null;

    const db = getDb();
    const products = queryProducts(db);
    const result = generateStylistRecommendations(query, products, fitProfile);

    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { error: "Unable to generate stylist recommendations." },
      { status: 400 }
    );
  }
}
