import type { FitProfile, Occasion, Product } from "./types";

export interface HarmonyResult {
  score: number;
  verdict: string;
  notes: string[];
}

const NEUTRAL_KEYWORDS = [
  "black",
  "white",
  "ivory",
  "cream",
  "beige",
  "sand",
  "charcoal",
  "graphite",
  "tan",
  "indigo",
  "brown",
  "espresso",
];

function isNeutralColor(colorName: string): boolean {
  const lower = colorName.toLowerCase();
  return NEUTRAL_KEYWORDS.some((k) => lower.includes(k));
}

export function scoreOutfitHarmony(items: Product[]): HarmonyResult {
  if (items.length === 0) {
    return { score: 0, verdict: "Add pieces to score", notes: [] };
  }
  if (items.length === 1) {
    return {
      score: 68,
      verdict: "Great starting piece",
      notes: ["Add a matching bottom or footwear to complete the look."],
    };
  }

  let score = 74;
  const notes: string[] = [];

  // Occasion alignment
  const occasions = items.map((i) => i.occasion);
  const dominantOccasion = occasions[0];
  const sameOccasionCount = occasions.filter((o) => o === dominantOccasion).length;
  if (sameOccasionCount === items.length) {
    score += 14;
    notes.push(`Cohesive ${dominantOccasion} occasion pairing across all pieces.`);
  } else if (sameOccasionCount >= items.length - 1) {
    score += 7;
    notes.push("Balanced cross-occasion smart-casual layering.");
  } else {
    score -= 6;
    notes.push("Eclectic mix — consider aligning footwear or top occasion.");
  }

  // Color palette harmony
  const neutralCount = items.filter((i) => isNeutralColor(i.color)).length;
  if (neutralCount >= items.length - 1) {
    score += 9;
    notes.push("Clean neutral-anchored palette keeps proportions effortless.");
  } else if (neutralCount >= 1) {
    score += 5;
    notes.push("Statement color grounded by neutral supporting pieces.");
  }

  // Completeness bonus
  const categories = new Set(items.map((i) => i.category));
  if (categories.has("Tops") && categories.has("Bottoms") && categories.has("Footwear")) {
    score += 2;
  }

  const finalScore = Math.min(98, Math.max(58, score));
  const verdict =
    finalScore >= 90
      ? "Runway-Ready Match"
      : finalScore >= 80
      ? "Stylist Approved"
      : "Good Mix";

  return { score: finalScore, verdict, notes };
}

export interface StylistOutfitSuggestion {
  title: string;
  occasion: Occasion;
  harmony: HarmonyResult;
  totalPrice: number;
  stylistNote: string;
  top: Product;
  bottom: Product;
  footwear: Product;
  accessory: Product;
}

export function generateStylistRecommendations(
  query: string,
  products: Product[],
  fitProfile?: FitProfile | null
): {
  detectedOccasion: Occasion | null;
  detectedBudget: number | null;
  suggestions: StylistOutfitSuggestion[];
} {
  const q = query.toLowerCase();

  let detectedOccasion: Occasion | null = null;
  if (/(ethnic|festive|diwali|wedding|kurta|traditional|sangeet)/.test(q)) {
    detectedOccasion = "Ethnic";
  } else if (/(party|club|date|night|evening|cocktail)/.test(q)) {
    detectedOccasion = "Party";
  } else if (/(office|work|formal|meeting|interview|business)/.test(q)) {
    detectedOccasion = "Office";
  } else if (/(casual|weekend|brunch|travel|street|everyday|chill)/.test(q)) {
    detectedOccasion = "Casual";
  }

  const budgetMatch = q.match(/(?:under|below|within|budget|rs\.?|₹)\s*(\d{3,5})/i);
  const detectedBudget = budgetMatch ? Number(budgetMatch[1]) : null;

  const tops = products.filter((p) => p.category === "Tops");
  const bottoms = products.filter((p) => p.category === "Bottoms");
  const footwear = products.filter((p) => p.category === "Footwear");
  const accessories = products.filter((p) => p.category === "Accessories");

  const candidates: StylistOutfitSuggestion[] = [];

  for (const top of tops) {
    if (detectedOccasion && top.occasion !== detectedOccasion) continue;

    // Pick best matching bottom, footwear, accessory
    const sortedBottoms = [...bottoms].sort((a, b) => {
      const aMatch = a.occasion === top.occasion ? 1 : 0;
      const bMatch = b.occasion === top.occasion ? 1 : 0;
      return bMatch - aMatch || a.price - b.price;
    });
    const sortedFootwear = [...footwear].sort((a, b) => {
      const aMatch = a.occasion === top.occasion ? 1 : 0;
      const bMatch = b.occasion === top.occasion ? 1 : 0;
      return bMatch - aMatch || a.price - b.price;
    });
    const sortedAcc = [...accessories].sort((a, b) => {
      const aMatch = a.occasion === top.occasion ? 1 : 0;
      const bMatch = b.occasion === top.occasion ? 1 : 0;
      return bMatch - aMatch || a.price - b.price;
    });

    const bottom = sortedBottoms[0];
    const shoe = sortedFootwear[0];
    const acc = sortedAcc[0];
    if (!bottom || !shoe || !acc) continue;

    const totalPrice = top.price + bottom.price + shoe.price + acc.price;
    const harmony = scoreOutfitHarmony([top, bottom, shoe, acc]);

    if (detectedBudget && totalPrice > detectedBudget * 1.25) continue;

    const sizeHint = fitProfile?.recommendedSize
      ? ` Recommended in your ${fitProfile.recommendedSize} (${fitProfile.preferredFit} fit).`
      : "";

    candidates.push({
      title: `${top.occasion} ${top.color} Edit`,
      occasion: top.occasion,
      harmony,
      totalPrice,
      stylistNote: `Pairs ${top.brand}'s ${top.color.toLowerCase()} ${top.fabric.toLowerCase()} top with ${bottom.color.toLowerCase()} bottoms and ${shoe.name.toLowerCase()}.${sizeHint}`,
      top,
      bottom,
      footwear: shoe,
      accessory: acc,
    });
  }

  // Fallback if budget filter was super tight
  if (candidates.length === 0 && tops.length > 0 && bottoms.length > 0 && footwear.length > 0 && accessories.length > 0) {
    const cheapestTop = [...tops].sort((a, b) => a.price - b.price)[0];
    const cheapestBottom = [...bottoms].sort((a, b) => a.price - b.price)[0];
    const cheapestShoe = [...footwear].sort((a, b) => a.price - b.price)[0];
    const cheapestAcc = [...accessories].sort((a, b) => a.price - b.price)[0];
    const totalPrice =
      cheapestTop.price + cheapestBottom.price + cheapestShoe.price + cheapestAcc.price;
    candidates.push({
      title: "Smart Value Capsule Look",
      occasion: cheapestTop.occasion,
      harmony: scoreOutfitHarmony([cheapestTop, cheapestBottom, cheapestShoe, cheapestAcc]),
      totalPrice,
      stylistNote: `Best-value complete 4-piece look curated from the catalog.`,
      top: cheapestTop,
      bottom: cheapestBottom,
      footwear: cheapestShoe,
      accessory: cheapestAcc,
    });
  }

  candidates.sort((a, b) => b.harmony.score - a.harmony.score || a.totalPrice - b.totalPrice);

  return {
    detectedOccasion,
    detectedBudget,
    suggestions: candidates.slice(0, 3),
  };
}
