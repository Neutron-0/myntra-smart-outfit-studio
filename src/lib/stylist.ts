import {
  evaluateOutfitCompatibility,
  type OutfitCompatibilityResult,
} from "./outfit-compatibility";
import type { FitProfile, Occasion, Product } from "./types";

export interface HarmonyResult {
  score: number;
  verdict: string;
  notes: string[];
}

/**
 * Backward-compatible wrapper around the transparent Outfit Compatibility Engine.
 */
export function scoreOutfitHarmony(items: Product[]): HarmonyResult {
  const res = evaluateOutfitCompatibility(items);
  return {
    score: res.overallScore ?? 0,
    verdict: res.verdict,
    notes: [res.summaryExplanation, ...res.improvements].filter(Boolean),
  };
}

export interface StylistQueryOptions {
  query?: string;
  occasion?: Occasion | "Any";
  budgetInr?: number | null;
  preferredColor?: string;
  stylePreference?: "Balanced" | "Tailored" | "Relaxed";
  includeAccessory?: boolean;
}

export interface StylistOutfitSuggestion {
  id: string;
  title: string;
  occasion: Occasion;
  harmony: HarmonyResult;
  compatibility: OutfitCompatibilityResult;
  totalPrice: number;
  stylistNote: string;
  missingWarnings: string[];
  top: Product;
  bottom: Product;
  footwear: Product;
  accessory: Product | null;
}

export function generateStylistRecommendations(
  input: string | StylistQueryOptions,
  products: Product[],
  fitProfile?: FitProfile | null
): {
  detectedOccasion: Occasion | null;
  detectedBudget: number | null;
  suggestions: StylistOutfitSuggestion[];
} {
  const opts: StylistQueryOptions =
    typeof input === "string" ? { query: input } : input;
  const q = (opts.query ?? "").toLowerCase();

  let detectedOccasion: Occasion | null =
    opts.occasion && opts.occasion !== "Any" ? opts.occasion : null;

  if (!detectedOccasion && q) {
    if (/(ethnic|festive|diwali|wedding|kurta|traditional|sangeet)/.test(q)) {
      detectedOccasion = "Ethnic";
    } else if (/(party|club|date|night|evening|cocktail)/.test(q)) {
      detectedOccasion = "Party";
    } else if (/(office|work|formal|meeting|interview|business)/.test(q)) {
      detectedOccasion = "Office";
    } else if (/(casual|weekend|brunch|travel|street|everyday|chill)/.test(q)) {
      detectedOccasion = "Casual";
    }
  }

  const budgetMatch = q.match(/(?:under|below|within|budget|rs\.?|₹)\s*(\d{3,5})/i);
  const detectedBudget =
    typeof opts.budgetInr === "number" && opts.budgetInr > 0
      ? opts.budgetInr
      : budgetMatch
      ? Number(budgetMatch[1])
      : null;

  const tops = products.filter((p) => p.category === "Tops");
  const bottoms = products.filter((p) => p.category === "Bottoms");
  const footwear = products.filter((p) => p.category === "Footwear");
  const accessories = products.filter((p) => p.category === "Accessories");

  if (tops.length === 0 || bottoms.length === 0 || footwear.length === 0) {
    return { detectedOccasion, detectedBudget, suggestions: [] };
  }

  const seenKeys = new Set<string>();
  const candidates: StylistOutfitSuggestion[] = [];
  const prefColor = opts.preferredColor?.trim().toLowerCase() ?? "";

  for (const top of tops) {
    if (detectedOccasion && top.occasion !== detectedOccasion) continue;

    for (const bottom of bottoms) {
      for (const shoe of footwear) {
        const acc =
          opts.includeAccessory !== false && accessories.length > 0
            ? accessories.find((a) => a.occasion === (detectedOccasion ?? top.occasion)) ??
              accessories[0]
            : null;

        const items = acc ? [top, bottom, shoe, acc] : [top, bottom, shoe];
        const totalPrice = items.reduce((s, p) => s + p.price, 0);

        if (detectedBudget && totalPrice > detectedBudget) continue;

        if (
          prefColor &&
          !items.some((i) => i.color.toLowerCase().includes(prefColor))
        ) {
          continue;
        }

        if (opts.stylePreference === "Tailored") {
          const hasSlimOrReg =
            top.garmentFit !== "Oversized" && bottom.garmentFit !== "Relaxed";
          if (!hasSlimOrReg) continue;
        } else if (opts.stylePreference === "Relaxed") {
          const hasRelaxed =
            top.garmentFit === "Relaxed" || bottom.garmentFit === "Relaxed";
          if (!hasRelaxed) continue;
        }

        const key = `${top.id}:${bottom.id}:${shoe.id}:${acc?.id ?? "none"}`;
        if (seenKeys.has(key)) continue;
        seenKeys.add(key);

        const compatibility = evaluateOutfitCompatibility(items, {
          targetOccasion: detectedOccasion ?? top.occasion,
          budgetInr: detectedBudget,
        });

        const missingWarnings: string[] = [];
        const hasMissingChart = items.some((i) =>
          i.variants.every((v) => !v.chestCm && !v.waistCm)
        );
        if (hasMissingChart) {
          missingWarnings.push(
            "Some items lack detailed garment measurement charts."
          );
        }

        const sizeHint = fitProfile?.recommendedSize
          ? ` Profile size: ${fitProfile.recommendedSize} (${fitProfile.preferredFit} fit).`
          : "";

        candidates.push({
          id: key,
          title: `${detectedOccasion ?? top.occasion} ${top.color} Look`,
          occasion: detectedOccasion ?? top.occasion,
          harmony: {
            score: compatibility.overallScore ?? 0,
            verdict: compatibility.verdict,
            notes: [
              compatibility.summaryExplanation,
              ...compatibility.improvements,
            ],
          },
          compatibility,
          totalPrice,
          stylistNote: `${compatibility.summaryExplanation}${sizeHint}`,
          missingWarnings,
          top,
          bottom,
          footwear: shoe,
          accessory: acc,
        });
      }
    }
  }

  candidates.sort(
    (a, b) =>
      (b.compatibility.overallScore ?? 0) - (a.compatibility.overallScore ?? 0) ||
      a.totalPrice - b.totalPrice
  );

  // Return top 4 diverse combinations (avoiding repeating the exact same top+bottom)
  const diverse: StylistOutfitSuggestion[] = [];
  const usedPairs = new Set<string>();
  for (const c of candidates) {
    const pairKey = `${c.top.id}:${c.bottom.id}`;
    if (usedPairs.has(pairKey)) continue;
    usedPairs.add(pairKey);
    diverse.push(c);
    if (diverse.length >= 4) break;
  }

  return {
    detectedOccasion,
    detectedBudget,
    suggestions: diverse,
  };
}
