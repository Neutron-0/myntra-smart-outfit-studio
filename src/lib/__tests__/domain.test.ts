import { describe, expect, it } from "vitest";
import { calculateSizeRecommendation } from "../size-advisor";
import { generateStylistRecommendations, scoreOutfitHarmony } from "../stylist";
import type { Product } from "../types";

const makeFixtureProduct = (overrides: Partial<Product>): Product => ({
  id: "00000000-0000-0000-0000-000000000001",
  slug: "fixture-item",
  externalId: "FIX-1",
  name: "Fixture Item",
  brand: "Studio",
  category: "Tops",
  productType: "Shirt",
  occasion: "Party",
  pricePaise: 199900,
  mrpPaise: 299900,
  price: 1999,
  mrp: 2999,
  currency: "INR",
  color: "Midnight Black",
  colorHex: "#18181B",
  fabric: "Cotton",
  garmentFit: "Regular",
  sizes: ["S", "M", "L", "XL"],
  variants: [],
  images: [],
  imageUrl: "https://example.com/img.jpg",
  tags: [],
  description: "Fixture description",
  isDemo: true,
  sourceUrl: null,
  lastVerifiedAt: null,
  ...overrides,
});

describe("Smart Size & Fit Confidence Advisor", () => {
  it("marks height/weight-only recommendations as limited evidence (<= 76%)", () => {
    const res = calculateSizeRecommendation(
      { heightCm: 174, weightKg: 70, preferredFit: "Regular" },
      "Regular"
    );
    expect(res.recommendedSize).toBe("M");
    expect(res.evidenceLevel).toBe("limited");
    expect(res.method).toBe("rule-based-estimate");
    expect(res.confidencePct).toBeLessThanOrEqual(76);
    expect(res.limitationNote).toContain("missing");
    expect(res.sizeBreakdown).toHaveLength(4);
  });

  it("uses garment size-chart measurements when variants provide chestCm", () => {
    const res = calculateSizeRecommendation(
      { heightCm: 176, weightKg: 72, preferredFit: "Regular" },
      "Regular",
      undefined,
      [
        { id: "1", sizeCode: "S", availabilityStatus: "in_stock", stockQty: 5, chestCm: 96, waistCm: null, lengthCm: 70, shoulderCm: 44, sizeChartSource: "Demo" },
        { id: "2", sizeCode: "M", availabilityStatus: "in_stock", stockQty: 5, chestCm: 102, waistCm: null, lengthCm: 72, shoulderCm: 46, sizeChartSource: "Demo" },
        { id: "3", sizeCode: "L", availabilityStatus: "in_stock", stockQty: 5, chestCm: 108, waistCm: null, lengthCm: 74, shoulderCm: 48, sizeChartSource: "Demo" },
      ]
    );
    expect(res.method).toBe("measurement-matched");
    expect(res.evidenceLevel).toBe("moderate");
  });

  it("returns insufficient-data for invalid measurements", () => {
    const res = calculateSizeRecommendation(
      { heightCm: 0, weightKg: 0, preferredFit: "Regular" },
      "Regular"
    );
    expect(res.evidenceLevel).toBe("insufficient");
    expect(res.method).toBe("insufficient-data");
  });

  it("raises confidence up to 95% when high feedback volume (>=5) exists", () => {
    const res = calculateSizeRecommendation(
      { heightCm: 174, weightKg: 70, preferredFit: "Regular" },
      "Regular",
      { runsSmallCount: 0, runsLargeCount: 0, totalCount: 8 }
    );
    expect(res.evidenceLevel).toBe("high");
    expect(res.confidencePct).toBeGreaterThanOrEqual(80);
    expect(res.confidencePct).toBeLessThanOrEqual(95);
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

describe("Deterministic Compatibility & Outfit Recommender", () => {
  const products: Product[] = [
    makeFixtureProduct({
      id: "00000000-0000-0000-0000-000000000011",
      category: "Tops",
      occasion: "Party",
    }),
    makeFixtureProduct({
      id: "00000000-0000-0000-0000-000000000012",
      category: "Bottoms",
      occasion: "Party",
      color: "Charcoal",
    }),
    makeFixtureProduct({
      id: "00000000-0000-0000-0000-000000000013",
      category: "Footwear",
      occasion: "Party",
      color: "Black",
    }),
    makeFixtureProduct({
      id: "00000000-0000-0000-0000-000000000014",
      category: "Accessories",
      occasion: "Party",
      sizes: ["Free Size"],
    }),
  ];

  it("scores cohesive occasion outfits >= 85", () => {
    const harmony = scoreOutfitHarmony(products.slice(0, 3));
    expect(harmony.score).toBeGreaterThanOrEqual(85);
  });

  it("generates party outfit suggestions from natural language query", () => {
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
