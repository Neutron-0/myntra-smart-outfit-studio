import { describe, expect, it } from "vitest";
import {
  generateCatalogueQualityReport,
  validateCatalogueProduct,
} from "../catalogue-quality";
import { DEV_PREVIEW_CATALOGUE } from "../dev-preview-catalogue";

describe("Catalogue Quality Validator & Bundled Demo Catalogue", () => {
  it("validates all 24 bundled Men/Women/Unisex demonstration products", () => {
    const report = generateCatalogueQualityReport(DEV_PREVIEW_CATALOGUE);
    expect(report.totalProducts).toBe(24);
    expect(report.verifiedCount).toBe(0);
    expect(report.demoCount).toBe(24);
    expect(report.purchasableCount).toBe(24);
    expect(report.departmentCoverage.Men).toBe(12);
    expect(report.departmentCoverage.Women).toBe(10);
    expect(report.departmentCoverage.Unisex).toBe(2);
    expect(report.categoryCoverage.Tops).toBeGreaterThanOrEqual(6);
    expect(report.categoryCoverage.Bottoms).toBeGreaterThanOrEqual(6);
    expect(report.categoryCoverage.Footwear).toBeGreaterThanOrEqual(4);
    expect(report.categoryCoverage.Accessories).toBeGreaterThanOrEqual(3);
  });

  it("marks products with invalid price or missing image as non-purchasable", () => {
    const valid = DEV_PREVIEW_CATALOGUE[0];
    const badPrice = { ...valid, pricePaise: 0 };
    expect(validateCatalogueProduct(badPrice).status).toBe("Invalid product");
    expect(validateCatalogueProduct(badPrice).purchasable).toBe(false);

    const noImage = { ...valid, imageUrl: "" };
    expect(validateCatalogueProduct(noImage).status).toBe("Missing image");
    expect(validateCatalogueProduct(noImage).purchasable).toBe(false);
  });
});
