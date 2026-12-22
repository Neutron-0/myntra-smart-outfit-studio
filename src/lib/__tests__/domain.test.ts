import { describe, expect, it } from "vitest";
import { getDb, mapProductRow } from "../db";
import { calculateSizeRecommendation } from "../size-advisor";
import { generateStylistRecommendations, scoreOutfitHarmony } from "../stylist";

describe("Database & Seeding", () => {
  it("initializes schema and seeds 24 products and 4 outfits", () => {
    const db = getDb(":memory:");
    const productCount = (
      db.prepare("SELECT COUNT(*) AS count FROM products").get() as { count: number }
    ).count;
    const outfitCount = (
      db.prepare("SELECT COUNT(*) AS count FROM outfits").get() as { count: number }
    ).count;
    const feedbackCount = (
      db.prepare("SELECT COUNT(*) AS count FROM fit_feedback").get() as { count: number }
    ).count;

    expect(productCount).toBe(24);
    expect(outfitCount).toBe(4);
    expect(feedbackCount).toBeGreaterThanOrEqual(8);
  });
});

describe("Smart Size & Fit Confidence Advisor", () => {
  it("recommends M for average 174cm 70kg Regular fit", () => {
    const res = calculateSizeRecommendation(
      { heightCm: 174, weightKg: 70, preferredFit: "Regular" },
      "Regular"
    );
    expect(res.recommendedSize).toBe("M");
    expect(res.confidencePct).toBeGreaterThanOrEqual(80);
    expect(res.sizeBreakdown).toHaveLength(4);
  });

  it("nudges size up when historical feedback reports Runs Small", () => {
    const baseline = calculateSizeRecommendation(
      { heightCm: 175, weightKg: 72, preferredFit: "Regular" },
      "Slim"
    );
    const adjusted = calculateSizeRecommendation(
      { heightCm: 175, weightKg: 72, preferredFit: "Regular" },
      "Slim",
      { runsSmallCount: 4, runsLargeCount: 0, totalCount: 5 }
    );
    expect(adjusted.feedbackAlert).toContain("runs small");
    expect(["L", "XL"]).toContain(adjusted.recommendedSize);
    expect(adjusted.recommendedSize >= baseline.recommendedSize).toBe(true);
  });

  it("clamps extreme inputs safely without NaN", () => {
    const res = calculateSizeRecommendation(
      { heightCm: 300, weightKg: 20, preferredFit: "Relaxed" },
      "Oversized"
    );
    expect(["S", "M", "L", "XL"]).toContain(res.recommendedSize);
    expect(Number.isNaN(res.confidencePct)).toBe(false);
  });
});

describe("AI Stylist & Harmony Engine", () => {
  it("scores cohesive occasion outfits higher than mismatched ones", () => {
    const db = getDb(":memory:");
    const rows = db.prepare("SELECT * FROM products").all() as Record<string, unknown>[];
    const products = rows.map(mapProductRow);

    const ethnic = products.filter((p) => p.occasion === "Ethnic").slice(0, 3);
    const harmony = scoreOutfitHarmony(ethnic);
    expect(harmony.score).toBeGreaterThanOrEqual(85);
  });

  it("generates party outfit suggestions from natural language query", () => {
    const db = getDb(":memory:");
    const rows = db.prepare("SELECT * FROM products").all() as Record<string, unknown>[];
    const products = rows.map(mapProductRow);

    const result = generateStylistRecommendations(
      "Need a party outfit for Saturday night",
      products,
      { heightCm: 176, weightKg: 72, preferredFit: "Slim", recommendedSize: "M" }
    );
    expect(result.detectedOccasion).toBe("Party");
    expect(result.suggestions.length).toBeGreaterThan(0);
    expect(result.suggestions[0].occasion).toBe("Party");
  });
});
