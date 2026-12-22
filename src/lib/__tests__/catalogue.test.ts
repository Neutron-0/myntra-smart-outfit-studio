import { describe, expect, it } from "vitest";
import { validateAndNormalizeCatalogueBatch } from "../catalogue/importer";

const validRecord = {
  slug: "demo-oxford-shirt",
  externalId: "EXT-101",
  name: "Powder Blue Oxford Shirt",
  brand: "Studio",
  category: "shirts",
  productType: "Oxford Shirt",
  occasion: "workwear",
  description: "Crisp cotton oxford shirt for office wear.",
  color: "Powder Blue",
  colorHex: "#93C5FD",
  fabric: "100% Cotton",
  garmentFit: "Regular",
  pricePaise: 169900,
  mrpPaise: 259900,
  currency: "INR",
  sourceUrl: "https://example.com/p/EXT-101",
  tags: ["office"],
  isDemo: true,
  source: {
    provider: "demo-fixture",
    providerProductId: "EXT-101",
    sourceUrl: "https://example.com/p/EXT-101",
    licenceTerms: "Demo fixture only",
    verificationStatus: "demo_only",
  },
  images: [
    {
      imageUrl: "https://images.unsplash.com/photo-1596755094514-f87e34085b2c",
      altText: "Blue cotton shirt",
      isPrimary: true,
      licenceInfo: "Unsplash License",
      verified: false,
    },
  ],
  variants: [
    { sizeCode: "M", availabilityStatus: "in_stock", stockQty: 5, chestCm: 102 },
    { sizeCode: "L", availabilityStatus: "unknown", stockQty: null, chestCm: 108 },
  ],
};

describe("Catalogue Import Pipeline & Provenance Validation", () => {
  it("normalizes valid categories/occasions and preserves unknown stock", () => {
    const res = validateAndNormalizeCatalogueBatch([validRecord]);
    expect(res.rejected).toHaveLength(0);
    expect(res.valid).toHaveLength(1);
    expect(res.valid[0].category).toBe("Tops");
    expect(res.valid[0].occasion).toBe("Office");
    expect(res.valid[0].variants[1].availabilityStatus).toBe("unknown");
    expect(res.valid[0].variants[1].stockQty).toBeNull();
  });

  it("rejects records where mrpPaise < pricePaise", () => {
    const bad = { ...validRecord, pricePaise: 300000, mrpPaise: 200000 };
    const res = validateAndNormalizeCatalogueBatch([bad]);
    expect(res.valid).toHaveLength(0);
    expect(res.rejected).toHaveLength(1);
    expect(res.rejected[0].reasons.join(" ")).toContain("mrpPaise");
  });

  it("rejects duplicate source identifiers and duplicate slugs within a batch", () => {
    const dup = { ...validRecord, slug: "demo-oxford-shirt-2" };
    const res = validateAndNormalizeCatalogueBatch([validRecord, dup]);
    expect(res.valid).toHaveLength(1);
    expect(res.rejected).toHaveLength(1);
    expect(res.rejected[0].reasons[0]).toContain("Duplicate source identity");
  });

  it("rejects records with missing image provenance or unsupported categories", () => {
    const noImg = { ...validRecord, images: [] };
    const badCat = {
      ...validRecord,
      slug: "bad-cat",
      externalId: "EXT-102",
      source: { ...validRecord.source, providerProductId: "EXT-102" },
      category: "Electronics",
    };
    const res = validateAndNormalizeCatalogueBatch([noImg, badCat]);
    expect(res.valid).toHaveLength(0);
    expect(res.rejected).toHaveLength(2);
  });
});
