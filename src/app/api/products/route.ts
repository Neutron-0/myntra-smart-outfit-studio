import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { queryProducts } from "@/lib/queries";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const category = searchParams.get("category");
  const occasion = searchParams.get("occasion");
  const minPriceParam = searchParams.get("minPrice");
  const maxPriceParam = searchParams.get("maxPrice");
  const size = searchParams.get("size");
  const q = searchParams.get("q");
  const sort = searchParams.get("sort");

  const db = getDb();
  const products = queryProducts(db, {
    category,
    occasion,
    minPrice: minPriceParam ? Number(minPriceParam) : null,
    maxPrice: maxPriceParam ? Number(maxPriceParam) : null,
    size,
    q,
    sort,
  });

  return NextResponse.json({ products, count: products.length });
}
