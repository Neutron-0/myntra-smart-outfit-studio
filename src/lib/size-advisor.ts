import type {
  ApparelSize,
  FitProfile,
  GarmentFit,
  ProductVariant,
  SizeAdviceResult,
  SizeScoreItem,
} from "./types";

const SIZES: ApparelSize[] = ["S", "M", "L", "XL"];

export interface FeedbackSkew {
  runsSmallCount: number;
  runsLargeCount: number;
  totalCount: number;
}

export function calculateSizeRecommendation(
  profile: FitProfile,
  garmentFit: GarmentFit = "Regular",
  feedbackSkew?: FeedbackSkew,
  variants?: ProductVariant[]
): SizeAdviceResult {
  const rawHeight = Number(profile.heightCm);
  const rawWeight = Number(profile.weightKg);

  if (!rawHeight || !rawWeight || rawHeight < 120 || rawWeight < 30) {
    return {
      recommendedSize: "M",
      confidencePct: 45,
      evidenceLevel: "insufficient",
      method: "insufficient-data",
      rationale:
        "Height or weight is missing or outside standard sizing bounds.",
      limitationNote:
        "Enter valid height (140–210 cm) and weight (40–135 kg) for a tailored estimate.",
      feedbackAlert: null,
      sizeBreakdown: SIZES.map((size) => ({
        size,
        confidencePct: 45,
        label: size === "M" ? "Recommended" : "Roomy",
      })),
    };
  }

  const heightCm = Math.min(210, Math.max(140, rawHeight));
  const weightKg = Math.min(135, Math.max(40, rawWeight));
  const heightM = heightCm / 100;
  const bmi = weightKg / (heightM * heightM);

  // Check if product variants provide genuine chest or waist measurements
  const measuredVariants = (variants ?? []).filter(
    (v) =>
      SIZES.includes(v.sizeCode as ApparelSize) &&
      (typeof v.chestCm === "number" || typeof v.waistCm === "number")
  );
  const hasMeasurements = measuredVariants.length >= 2;

  let continuousIndex: number;

  if (hasMeasurements) {
    // Estimate body chest (cm) and waist (cm) from height/weight + fit ease
    const estBodyChest = 64 + weightKg * 0.44 + (heightCm - 170) * 0.14;
    const estBodyWaist = 50 + weightKg * 0.43 + (heightCm - 170) * 0.08;
    const easeChest =
      profile.preferredFit === "Slim"
        ? 6
        : profile.preferredFit === "Relaxed"
        ? 14
        : 10;
    const easeWaist =
      profile.preferredFit === "Slim"
        ? 2
        : profile.preferredFit === "Relaxed"
        ? 7
        : 4;

    const targetChest = estBodyChest + easeChest;
    const targetWaist = estBodyWaist + easeWaist;

    let bestScore = Infinity;
    let bestVariantIdx = 1;
    for (const v of measuredVariants) {
      const idx = SIZES.indexOf(v.sizeCode as ApparelSize);
      const diff =
        typeof v.chestCm === "number"
          ? Math.abs(v.chestCm - targetChest)
          : Math.abs((v.waistCm ?? targetWaist) - targetWaist);
      if (diff < bestScore) {
        bestScore = diff;
        bestVariantIdx = idx;
      }
    }
    continuousIndex = bestVariantIdx;
  } else {
    const heightScore = (heightCm - 156) / 14;
    const weightScore = (weightKg - 50) / 15;
    const bmiNudge = bmi > 26 ? 0.25 : bmi < 19.5 ? -0.2 : 0;
    continuousIndex = heightScore * 0.42 + weightScore * 0.58 + bmiNudge;

    if (profile.preferredFit === "Slim") {
      continuousIndex -= 0.22;
    } else if (profile.preferredFit === "Relaxed") {
      continuousIndex += 0.28;
    }
  }

  // Garment cut adjustment
  if (garmentFit === "Slim") {
    continuousIndex += hasMeasurements ? 0.15 : 0.25;
  } else if (garmentFit === "Relaxed") {
    continuousIndex -= hasMeasurements ? 0.1 : 0.15;
  } else if (garmentFit === "Oversized") {
    continuousIndex -= hasMeasurements ? 0.2 : 0.35;
  }

  // Historical feedback skew adjustment
  const feedbackCount = feedbackSkew?.totalCount ?? 0;
  let feedbackAlert: string | null = null;
  if (feedbackSkew && feedbackCount >= 2) {
    const smallRatio = feedbackSkew.runsSmallCount / feedbackCount;
    const largeRatio = feedbackSkew.runsLargeCount / feedbackCount;
    if (smallRatio >= 0.4) {
      continuousIndex += 0.38;
      feedbackAlert = `${Math.round(smallRatio * 100)}% of buyers noted this item runs small — size adjusted up.`;
    } else if (largeRatio >= 0.4) {
      continuousIndex -= 0.38;
      feedbackAlert = `${Math.round(largeRatio * 100)}% of buyers noted this item runs large — size adjusted down.`;
    }
  }

  const clampedIndex = Math.min(3, Math.max(0, continuousIndex));
  const bestIdx = Math.round(clampedIndex);
  const recommendedSize = SIZES[bestIdx];

  const evidenceLevel: SizeAdviceResult["evidenceLevel"] =
    feedbackCount >= 5
      ? "high"
      : feedbackCount >= 2 || hasMeasurements
      ? "moderate"
      : "limited";

  const method: SizeAdviceResult["method"] =
    feedbackCount >= 2
      ? "feedback-calibrated"
      : hasMeasurements
      ? "measurement-matched"
      : "rule-based-estimate";

  const maxAllowedConfidence =
    evidenceLevel === "high" ? 94 : evidenceLevel === "moderate" ? 85 : 76;
  const distanceFromCenter = Math.abs(clampedIndex - bestIdx);
  const rawConfidence = 92 - distanceFromCenter * 22 - (feedbackAlert ? 3 : 0);
  const confidencePct = Math.round(
    Math.min(maxAllowedConfidence, Math.max(58, rawConfidence))
  );

  const sizeBreakdown: SizeScoreItem[] = SIZES.map((size, idx) => {
    const diff = idx - clampedIndex;
    const absDiff = Math.abs(diff);
    const score =
      idx === bestIdx
        ? confidencePct
        : Math.round(
            Math.max(
              22,
              Math.min(maxAllowedConfidence - 6, 86 - absDiff * 26)
            )
          );

    let label: SizeScoreItem["label"];
    if (idx === bestIdx) {
      label = "Recommended";
    } else if (diff <= -1.2) {
      label = "Too Snug";
    } else if (diff < 0) {
      label = "Snug";
    } else if (diff >= 1.2) {
      label = "Too Loose";
    } else {
      label = "Roomy";
    }

    return { size, confidencePct: score, label };
  });

  const limitationNote = !hasMeasurements
    ? "Detailed garment measurements are missing; this is a height/weight rule-based estimate rather than a measurement-verified match."
    : feedbackCount < 2
    ? "Matched against garment size-chart measurements, but limited buyer fit feedback is available yet."
    : null;

  const rationale = hasMeasurements
    ? `Matched ${heightCm}cm / ${weightKg}kg (${profile.preferredFit} preference) against this ${garmentFit}-cut item's size chart.`
    : `Estimated from ${heightCm}cm / ${weightKg}kg, ${profile.preferredFit} preference, and ${garmentFit} cut.`;

  return {
    recommendedSize,
    confidencePct,
    evidenceLevel,
    method,
    rationale,
    limitationNote,
    feedbackAlert,
    sizeBreakdown,
  };
}
