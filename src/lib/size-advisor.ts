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

  // Base continuous index: 0 = S, 1 = M, 2 = L, 3 = XL
  // Height factor: 160cm -> ~0.3, 173cm -> ~1.15, 183cm -> ~1.85, 192cm -> ~2.45
  const heightScore = (heightCm - 156) / 14;
  // Weight/BMI factor: 55kg -> ~0.3, 68kg -> ~1.1, 80kg -> ~1.9, 95kg -> ~2.8
  const weightScore = (weightKg - 50) / 15;
  const bmiNudge = bmi > 26 ? 0.25 : bmi < 19.5 ? -0.2 : 0;

  let continuousIndex = heightScore * 0.42 + weightScore * 0.58 + bmiNudge;

  // User fit preference adjustment
  if (profile.preferredFit === "Slim") {
    continuousIndex -= 0.22;
  } else if (profile.preferredFit === "Relaxed") {
    continuousIndex += 0.28;
  }

  // Garment cut adjustment
  if (garmentFit === "Slim") {
    continuousIndex += 0.25;
  } else if (garmentFit === "Relaxed") {
    continuousIndex -= 0.15;
  } else if (garmentFit === "Oversized") {
    continuousIndex -= 0.35;
  }

  // Historical feedback skew adjustment
  let feedbackAlert: string | null = null;
  if (feedbackSkew && feedbackSkew.totalCount >= 2) {
    const smallRatio = feedbackSkew.runsSmallCount / feedbackSkew.totalCount;
    const largeRatio = feedbackSkew.runsLargeCount / feedbackSkew.totalCount;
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

  const distanceFromCenter = Math.abs(clampedIndex - bestIdx);
  const baseConfidence = 96 - distanceFromCenter * 24 - (feedbackAlert ? 3 : 0);
  const confidencePct = Math.round(Math.min(97, Math.max(64, baseConfidence)));

  const sizeBreakdown: SizeScoreItem[] = SIZES.map((size, idx) => {
    const diff = idx - clampedIndex;
    const absDiff = Math.abs(diff);
    const score =
      idx === bestIdx
        ? confidencePct
        : Math.round(Math.max(22, Math.min(84, 92 - absDiff * 30)));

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

  const rationale = `Based on ${heightCm}cm, ${weightKg}kg, your ${profile.preferredFit} preference, and this item's ${garmentFit} cut.`;

  return {
    recommendedSize,
    confidencePct,
    rationale,
    feedbackAlert,
    sizeBreakdown,
  };
}
