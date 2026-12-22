import type { Occasion, Product } from "./types";

export interface CompatibilityDimension {
  label: string;
  status: "Strong" | "Good" | "Partial" | "Needs Attention" | "Within Budget" | "Over Budget" | "Not Set" | "Complete" | "Incomplete";
  score: number;
  weight: number;
  detail: string;
}

export interface OutfitCompatibilityResult {
  overallScore: number | null;
  insufficientData: boolean;
  verdict: string;
  summaryExplanation: string;
  improvements: string[];
  dimensions: {
    occasion: CompatibilityDimension;
    colour: CompatibilityDimension;
    garment: CompatibilityDimension;
    completeness: CompatibilityDimension;
    budget: CompatibilityDimension;
  };
}

interface Rgb {
  r: number;
  g: number;
  b: number;
}

function hexToRgb(hex: string): Rgb | null {
  const clean = hex.replace("#", "").trim();
  if (!/^[0-9A-Fa-f]{6}$/.test(clean)) return null;
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

function colorSaturation(rgb: Rgb): number {
  const max = Math.max(rgb.r, rgb.g, rgb.b) / 255;
  const min = Math.min(rgb.r, rgb.g, rgb.b) / 255;
  return max === 0 ? 0 : (max - min) / max;
}

function colorLuminance(rgb: Rgb): number {
  return (0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b) / 255;
}

function isOccasionCompatiblePair(a: Occasion, b: Occasion): boolean {
  if (a === b) return true;
  const pair = [a, b].sort().join("+");
  return pair === "Casual+Office" || pair === "Casual+Party";
}

export function evaluateOutfitCompatibility(
  items: Product[],
  options: {
    targetOccasion?: Occasion;
    budgetInr?: number | null;
  } = {}
): OutfitCompatibilityResult {
  const totalPrice = items.reduce((s, p) => s + p.price, 0);
  const targetOccasion = options.targetOccasion ?? items[0]?.occasion ?? "Casual";

  if (items.length < 2) {
    return {
      overallScore: null,
      insufficientData: true,
      verdict: "Add at least 2 pieces to evaluate",
      summaryExplanation:
        items.length === 0
          ? "Select a Top, Bottom, Footwear, or Accessory to evaluate outfit compatibility."
          : `Started with ${items[0].brand} ${items[0].name}. Add at least one more piece to analyze colour, occasion, and silhouette harmony.`,
      improvements: [
        "Pair at least a Top and Bottom (or Footwear) to compute a weighted compatibility breakdown.",
      ],
      dimensions: {
        occasion: {
          label: "Occasion Compatibility",
          status: "Partial",
          score: 0,
          weight: 0.3,
          detail: "Insufficient pieces to evaluate occasion alignment.",
        },
        colour: {
          label: "Colour Coordination",
          status: "Partial",
          score: 0,
          weight: 0.25,
          detail: "Add a second colour to evaluate contrast and palette balance.",
        },
        garment: {
          label: "Garment Compatibility",
          status: "Partial",
          score: 0,
          weight: 0.25,
          detail: "Need at least 2 garments to check silhouette & fit balance.",
        },
        completeness: {
          label: "Outfit Completeness",
          status: "Incomplete",
          score: items.length === 1 ? 30 : 0,
          weight: 0.2,
          detail: `${items.length}/3 core pieces selected (Top, Bottom, Footwear).`,
        },
        budget: {
          label: "Budget Compatibility",
          status: options.budgetInr
            ? totalPrice <= options.budgetInr
              ? "Within Budget"
              : "Over Budget"
            : "Not Set",
          score: 100,
          weight: 0,
          detail: options.budgetInr
            ? `₹${totalPrice.toLocaleString("en-IN")} vs ₹${options.budgetInr.toLocaleString("en-IN")} budget.`
            : "No outfit budget limit set.",
        },
      },
    };
  }

  const improvements: string[] = [];

  // 1. Occasion Compatibility (30%)
  const exactMatches = items.filter((i) => i.occasion === targetOccasion).length;
  const compatibleMatches = items.filter((i) =>
    isOccasionCompatiblePair(i.occasion, targetOccasion)
  ).length;
  let occasionScore = 50;
  let occasionStatus: CompatibilityDimension["status"] = "Needs Attention";
  let occasionDetail = "";

  if (exactMatches === items.length) {
    occasionScore = 100;
    occasionStatus = "Strong";
    occasionDetail = `All ${items.length} pieces are tailored for ${targetOccasion} wear.`;
  } else if (compatibleMatches === items.length) {
    occasionScore = 82;
    occasionStatus = "Good";
    occasionDetail = `Blends ${targetOccasion} pieces with compatible smart-casual items.`;
  } else {
    occasionScore = 48;
    occasionStatus = "Needs Attention";
    occasionDetail = `Some pieces clash with the ${targetOccasion} dress code.`;
    improvements.push(`Swap mismatched pieces to better align with ${targetOccasion}.`);
  }

  // 2. Colour Coordination (25%)
  const rgbs = items
    .map((i) => ({ item: i, rgb: hexToRgb(i.colorHex) }))
    .filter((x): x is { item: Product; rgb: Rgb } => x.rgb !== null);

  let colourScore = 72;
  let colourStatus: CompatibilityDimension["status"] = "Good";
  let colourDetail = "";

  if (rgbs.length < 2) {
    colourScore = 60;
    colourStatus = "Partial";
    colourDetail = "Missing colour hex metadata on some items; partial estimate.";
  } else {
    const sats = rgbs.map((x) => colorSaturation(x.rgb));
    const lums = rgbs.map((x) => colorLuminance(x.rgb));
    const highSatCount = sats.filter((s) => s > 0.45).length;
    const lumSpread = Math.max(...lums) - Math.min(...lums);

    if (highSatCount <= 1 && lumSpread >= 0.25) {
      colourScore = 94;
      colourStatus = "Strong";
      colourDetail = `Balanced contrast (${items.map((i) => i.color).join(" + ")}) with controlled accent saturation.`;
    } else if (highSatCount <= 2) {
      colourScore = 82;
      colourStatus = "Good";
      colourDetail = `Cohesive palette pairing ${items.map((i) => i.color).join(" and ")}.`;
    } else {
      colourScore = 58;
      colourStatus = "Needs Attention";
      colourDetail = "Multiple high-saturation colours compete for focus.";
      improvements.push("Anchor bright pieces with a neutral trouser or shoe.");
    }
  }

  // 3. Garment Silhouette & Fit Compatibility (25%)
  const top = items.find((i) => i.category === "Tops");
  const bottom = items.find((i) => i.category === "Bottoms");
  let garmentScore = 80;
  let garmentStatus: CompatibilityDimension["status"] = "Good";
  let garmentDetail = "";

  if (top && bottom) {
    const pair = `${top.garmentFit}+${bottom.garmentFit}`;
    if (
      pair === "Relaxed+Slim" ||
      pair === "Oversized+Slim" ||
      pair === "Regular+Regular" ||
      pair === "Slim+Slim"
    ) {
      garmentScore = 92;
      garmentStatus = "Strong";
      garmentDetail = `${top.garmentFit} ${top.productType} balances cleanly with ${bottom.garmentFit} ${bottom.productType}.`;
    } else if (pair === "Oversized+Relaxed") {
      garmentScore = 62;
      garmentStatus = "Needs Attention";
      garmentDetail = "Both top and bottom have roomy cuts, which may feel overly loose.";
      improvements.push("Pair an oversized top with slim or tapered bottoms for proportion.");
    } else {
      garmentScore = 82;
      garmentStatus = "Good";
      garmentDetail = `${top.fabric} top pairs comfortably with ${bottom.fabric} bottoms.`;
    }
  } else {
    garmentScore = 72;
    garmentStatus = "Partial";
    garmentDetail = "Add both a Top and Bottom to evaluate upper/lower silhouette balance.";
  }

  // 4. Completeness (20%)
  const categories = new Set(items.map((i) => i.category));
  const coreCount = (["Tops", "Bottoms", "Footwear"] as const).filter((c) =>
    categories.has(c)
  ).length;
  const completenessScore =
    coreCount === 3 ? 100 : coreCount === 2 ? 68 : 40;
  const completenessStatus: CompatibilityDimension["status"] =
    coreCount === 3 ? "Complete" : "Incomplete";
  const completenessDetail =
    coreCount === 3
      ? categories.has("Accessories")
        ? "Complete 4-piece look (Top + Bottom + Footwear + Accessory)."
        : "Complete 3-piece core look (Accessory optional)."
      : `${coreCount}/3 core categories selected.`;

  if (coreCount < 3) {
    const missing = (["Tops", "Bottoms", "Footwear"] as const).filter(
      (c) => !categories.has(c)
    );
    improvements.push(`Add ${missing.join(" and ")} to complete the core outfit.`);
  }

  // 5. Budget Compatibility
  let budgetStatus: CompatibilityDimension["status"] = "Not Set";
  let budgetScore = 100;
  let budgetDetail = "No budget limit specified.";
  if (typeof options.budgetInr === "number" && options.budgetInr > 0) {
    if (totalPrice <= options.budgetInr) {
      budgetStatus = "Within Budget";
      budgetScore = 100;
      budgetDetail = `₹${totalPrice.toLocaleString("en-IN")} is within your ₹${options.budgetInr.toLocaleString("en-IN")} budget.`;
    } else {
      budgetStatus = "Over Budget";
      const overBy = totalPrice - options.budgetInr;
      budgetScore = 40;
      budgetDetail = `₹${overBy.toLocaleString("en-IN")} over your ₹${options.budgetInr.toLocaleString("en-IN")} budget.`;
      improvements.push(
        `Swap a higher-priced piece to save ₹${overBy.toLocaleString("en-IN")} and stay within budget.`
      );
    }
  }

  const weighted =
    occasionScore * 0.3 +
    colourScore * 0.25 +
    garmentScore * 0.25 +
    completenessScore * 0.2;
  const overallScore = Math.round(
    options.budgetInr && totalPrice > options.budgetInr
      ? Math.max(40, weighted - 12)
      : weighted
  );

  const verdict =
    overallScore >= 88
      ? "Strong Pairing"
      : overallScore >= 75
      ? "Good Match"
      : "Needs Refinement";

  const summaryExplanation = `${colourDetail} ${garmentDetail}`.trim();

  return {
    overallScore,
    insufficientData: false,
    verdict,
    summaryExplanation,
    improvements,
    dimensions: {
      occasion: {
        label: "Occasion Compatibility",
        status: occasionStatus,
        score: occasionScore,
        weight: 0.3,
        detail: occasionDetail,
      },
      colour: {
        label: "Colour Coordination",
        status: colourStatus,
        score: colourScore,
        weight: 0.25,
        detail: colourDetail,
      },
      garment: {
        label: "Garment Compatibility",
        status: garmentStatus,
        score: garmentScore,
        weight: 0.25,
        detail: garmentDetail,
      },
      completeness: {
        label: "Outfit Completeness",
        status: completenessStatus,
        score: completenessScore,
        weight: 0.2,
        detail: completenessDetail,
      },
      budget: {
        label: "Budget Compatibility",
        status: budgetStatus,
        score: budgetScore,
        weight: 0,
        detail: budgetDetail,
      },
    },
  };
}
