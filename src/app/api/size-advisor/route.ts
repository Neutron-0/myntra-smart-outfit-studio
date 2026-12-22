import { NextRequest, NextResponse } from "next/server";
import { getPgProductFeedbackSkew } from "@/lib/pg-queries";
import { calculateSizeRecommendation } from "@/lib/size-advisor";
import {
  createSupabaseServerClient,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import type { GarmentFit } from "@/lib/types";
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

    if (isSupabaseConfigured()) {
      const supabase = await createSupabaseServerClient();

      if (productId) {
        const { data: prod } = await supabase
          .from("products")
          .select("garment_fit")
          .eq("id", productId)
          .maybeSingle();

        if (!prod) {
          return NextResponse.json(
            { error: "Product not found." },
            { status: 404 }
          );
        }
        garmentFit = prod.garment_fit as GarmentFit;
        feedbackSkew = await getPgProductFeedbackSkew(supabase, productId);
      }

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
    }

    const advice = calculateSizeRecommendation(
      { heightCm, weightKg, preferredFit },
      garmentFit,
      feedbackSkew
    );

    return NextResponse.json(advice);
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 }
    );
  }
}
