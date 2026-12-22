import { NextResponse, connection } from "next/server";
import { getDb } from "@/lib/db";
import { queryInsights } from "@/lib/queries";

export async function GET() {
  await connection();
  const db = getDb();
  const insights = queryInsights(db);
  return NextResponse.json(insights);
}
