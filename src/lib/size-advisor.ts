import type {
  ApparelSize,
  FitProfile,
  GarmentFit,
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
  feedbackSkew?: FeedbackSkew
): SizeAdviceResult {
  const heightCm = Math.min(210, Math.max(140, Number(profile.heightCm) || 172));
  const weightKg = Math.min(135, Math.max(40, Number(profile.weightKg) || 68));
  const heightM = heightCm / 100;
  const bmi = weightKg / (heightM * heightM);

  const heightScore = (heightCm - 156) / 14;
  const weightScore = (weightKg - 50) / 15;
  const bmiNudge = bmi > 26 ? 0.25 : bmi < 19.5 ? -0.2 : 0;

  let continuousIndex = heightScore * 0.42 + weightScore * 0.58 + bmiNudge;

  if (profile.preferredFit === "Slim") {
    continuousIndex -= 0.22;
  } else if (profile.preferredFit === "Relaxed") {
    continuousIndex += 0.28;
  }

  if (garmentFit === "Slim") {
    continuousIndex += 0.25;
  } else if (garmentFit === "Relaxed") {
    continuousIndex -= 0.15;
  } else if (garmentFit === "Oversized") {
    continuousIndex -= 0.35;
  }

  const feedbackCount = feedbackSkew?.totalCount ?? 0;
  let feedbackAlert: string | null = null;
  if (feedbackSkew && feedbackCount >= 2) {
    const smallRatio = feedbackSkew.runsSmallCount / feedbackCount;
    const largeRatio = feedbackSkew.runsLargeCount / feedbackCount;
    if (smallRatio >= 0.4) {
      continuousIndex += 0.38;
      feedbackAlert = `${Math.round(smallRatio * 100)}% of recent buyers noted this item runs small — size adjusted up for comfort.`;
    } else if (largeRatio >= 0.4) {
      continuousIndex -= 0.38;
      feedbackAlert = `${Math.round(largeRatio * 100)}% of recent buyers noted this item runs large — size adjusted down.`;
    }
  }

  const clampedIndex = Math.min(3, Math.max(0, continuousIndex));
  const bestIdx = Math.round(clampedIndex);
  const recommendedSize = SIZES[bestIdx];

  const evidenceLevel: SizeAdviceResult["evidenceLevel"] =
    feedbackCount >= 5 ? "high" : feedbackCount >= 2 ? "moderate" : "low";

  const distanceFromCenter = Math.abs(clampedIndex - bestIdx);
  // Cap confidence when feedback evidence is low so estimates aren't overstated
  const maxAllowedConfidence =
    evidenceLevel === "high" ? 95 : evidenceLevel === "moderate" ? 86 : 78;
  const rawConfidence = 94 - distanceFromCenter * 24 - (feedbackAlert ? 3 : 0);
  const confidencePct = Math.round(
    Math.min(maxAllowedConfidence, Math.max(58, rawConfidence))
  );

  const sizeBreakdown: SizeScoreItem[] = SIZES.map((size, idx) => {
    const diff = idx - clampedIndex;
    const absDiff = Math.abs(diff);
    const score =
      idx === bestIdx
        ? confidencePct
        : Math.round(Math.max(22, Math.min(maxAllowedConfidence - 6, 88 - absDiff * 28)));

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

  const basisLabel =
    evidenceLevel === "low"
      ? "Estimated from height/weight & garment cut (limited buyer feedback)."
      : `Feedback-calibrated (${feedbackCount} buyer reports) + ${garmentFit} cut.`;

  const rationale = `${basisLabel} Profile: ${heightCm}cm, ${weightKg}kg, ${profile.preferredFit} preference.`;

  return {
    recommendedSize,
    confidencePct,
    evidenceLevel,
    rationale,
    feedbackAlert,
    sizeBreakdown,
  };
}
