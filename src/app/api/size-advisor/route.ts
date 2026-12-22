import { NextRequest, NextResponse } from "next/server";
import { getPgProductFeedbackSkew } from "@/lib/pg-queries";
import { calculateSizeRecommendation } from "@/lib/size-advisor";
import {
  createSupabaseServerClient,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import type { GarmentFit, ProductVariant, SizeCode } from "@/lib/types";
import { SizeAdvisorRequestSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = SizeAdvisorRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid size advisor parameters.", details: parsed.error.issues },
        { status: 400 }
      );
    }

    const { heightCm, weightKg, preferredFit, productId, saveProfile } =
      parsed.data;

    let garmentFit: GarmentFit = "Regular";
    let feedbackSkew;
    let variants: ProductVariant[] | undefined;

    if (isSupabaseConfigured()) {
      const supabase = await createSupabaseServerClient();

      if (saveProfile) {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!user) {
          return NextResponse.json(
            { error: "Authentication required to save fit profile." },
            { status: 401 }
          );
        }
        await supabase.from("fit_profiles").upsert(
          {
            user_id: user.id,
            height_cm: Math.round(heightCm),
            weight_kg: Math.round(weightKg),
            preferred_fit: preferredFit,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "user_id" }
        );
      }

      if (productId) {
        const { data: prod } = await supabase
          .from("products")
          .select("garment_fit, product_variants(*)")
          .eq("id", productId)
          .maybeSingle();

        if (!prod) {
          return NextResponse.json(
            { error: "Product not found." },
            { status: 404 }
          );
        }
        garmentFit = prod.garment_fit as GarmentFit;
        const rawVariants = (
          prod as {
            product_variants?: Array<{
              id: string;
              size_code: SizeCode;
              availability_status: ProductVariant["availabilityStatus"];
              stock_qty: number | null;
              chest_cm: number | null;
              waist_cm: number | null;
              length_cm: number | null;
              shoulder_cm: number | null;
              size_chart_source: string | null;
            }>;
          }
        ).product_variants;
        if (Array.isArray(rawVariants)) {
          variants = rawVariants.map((v) => ({
            id: v.id,
            sizeCode: v.size_code,
            availabilityStatus: v.availability_status,
            stockQty: v.stock_qty,
            chestCm: v.chest_cm,
            waistCm: v.waist_cm,
            lengthCm: v.length_cm,
            shoulderCm: v.shoulder_cm,
            sizeChartSource: v.size_chart_source,
          }));
        }
        feedbackSkew = await getPgProductFeedbackSkew(supabase, productId);
      }
    }

    const advice = calculateSizeRecommendation(
      { heightCm, weightKg, preferredFit },
      garmentFit,
      feedbackSkew,
      variants
    );

    return NextResponse.json(advice);
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 }
    );
  }
}
