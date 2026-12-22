import { describe, expect, it } from "vitest";
import { DEV_PREVIEW_CATALOGUE } from "../dev-preview-catalogue";
import { evaluateOutfitCompatibility } from "../outfit-compatibility";
import {
  decodeOutfitShareParams,
  encodeOutfitShareParams,
} from "../outfit-share";
import { generateStylistRecommendations } from "../stylist";

describe("Explainable Outfit Compatibility Engine", () => {
  const top = DEV_PREVIEW_CATALOGUE.find((p) => p.category === "Tops")!;
  const bottom = DEV_PREVIEW_CATALOGUE.find((p) => p.category === "Bottoms")!;
  const footwear = DEV_PREVIEW_CATALOGUE.find(
    (p) => p.category === "Footwear"
  )!;

  it("returns insufficientData=true and null score when fewer than 2 items are selected", () => {
    const empty = evaluateOutfitCompatibility([]);
    expect(empty.insufficientData).toBe(true);
    expect(empty.overallScore).toBeNull();

    const one = evaluateOutfitCompatibility([top]);
    expect(one.insufficientData).toBe(true);
    expect(one.overallScore).toBeNull();
  });

  it("computes deterministic, explainable 5-dimension scores for a complete outfit", () => {
    const a = evaluateOutfitCompatibility([top, bottom, footwear], {
      targetOccasion: "Casual",
      budgetInr: 10000,
    });
    const b = evaluateOutfitCompatibility([top, bottom, footwear], {
      targetOccasion: "Casual",
      budgetInr: 10000,
    });

    expect(a.insufficientData).toBe(false);
    expect(a.overallScore).toBe(b.overallScore);
    expect(a.dimensions.completeness.status).toBe("Complete");
    expect(a.dimensions.budget.status).toBe("Within Budget");
    expect(a.summaryExplanation.length).toBeGreaterThan(10);
  });

  it("flags over-budget outfits and provides improvement guidance", () => {
    const res = evaluateOutfitCompatibility([top, bottom, footwear], {
      targetOccasion: "Casual",
      budgetInr: 3000,
    });
    expect(res.dimensions.budget.status).toBe("Over Budget");
    expect(res.improvements.some((i) => i.includes("budget"))).toBe(true);
  });
});

describe("Smart Look Recommender", () => {
  it("generates unique combinations respecting budget and occasion", () => {
    const res = generateStylistRecommendations(
      { occasion: "Office", budgetInr: 15000, stylePreference: "Tailored" },
      DEV_PREVIEW_CATALOGUE
    );
    expect(res.suggestions.length).toBeGreaterThan(0);
    for (const s of res.suggestions) {
      expect(s.totalPrice).toBeLessThanOrEqual(15000);
      expect(s.compatibility.insufficientData).toBe(false);
    }
    const ids = res.suggestions.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("returns honest empty array when budget is impossibly low", () => {
    const res = generateStylistRecommendations(
      { occasion: "Party", budgetInr: 1000 },
      DEV_PREVIEW_CATALOGUE
    );
    expect(res.suggestions).toHaveLength(0);
  });
});

describe("Client-Only Share URL Codec", () => {
  const top = DEV_PREVIEW_CATALOGUE.find((p) => p.category === "Tops")!;
  const bottom = DEV_PREVIEW_CATALOGUE.find((p) => p.category === "Bottoms")!;

  it("encodes and reconstructs an outfit without leaking personal data", () => {
    const qs = encodeOutfitShareParams(
      { top, bottom, footwear: null, accessory: null },
      "Office",
      "Boardroom Look"
    );
    expect(qs).not.toContain("height");
    expect(qs).not.toContain("weight");

    const decoded = decodeOutfitShareParams(
      new URLSearchParams(qs),
      DEV_PREVIEW_CATALOGUE
    );
    expect(decoded.hasShareParams).toBe(true);
    expect(decoded.draft.top?.id).toBe(top.id);
    expect(decoded.draft.bottom?.id).toBe(bottom.id);
    expect(decoded.occasion).toBe("Office");
    expect(decoded.title).toBe("Boardroom Look");
    expect(decoded.missingRefs).toHaveLength(0);
  });

  it("reports unknown product slugs gracefully", () => {
    const decoded = decodeOutfitShareParams(
      new URLSearchParams("top=nonexistent-slug&occasion=Party"),
      DEV_PREVIEW_CATALOGUE
    );
    expect(decoded.hasShareParams).toBe(true);
    expect(decoded.draft.top).toBeNull();
    expect(decoded.missingRefs).toContain("nonexistent-slug");
  });
});
