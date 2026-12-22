import type { Product } from "./types";

export type QualityStatus =
  | "Verified"
  | "Partially verified"
  | "Missing product information"
  | "Missing image"
  | "Unavailable source"
  | "Invalid product";

export interface ProductQualityCheck {
  productId: string;
  slug: string;
  status: QualityStatus;
  purchasable: boolean;
  issues: string[];
}

export interface CatalogueQualityReport {
  totalProducts: number;
  verifiedCount: number;
  demoCount: number;
  purchasableCount: number;
  statusCounts: Record<QualityStatus, number>;
  departmentCoverage: Record<string, number>;
  categoryCoverage: Record<string, number>;
  checks: ProductQualityCheck[];
}

export function validateCatalogueProduct(
  product: Product
): ProductQualityCheck {
  const issues: string[] = [];

  if (!product.id || !product.slug || !product.brand || !product.name) {
    issues.push("Missing core identifier, brand, or product name");
    return {
      productId: product.id || "unknown",
      slug: product.slug || "unknown",
      status: "Invalid product",
      purchasable: false,
      issues,
    };
  }

  if (
    !Number.isInteger(product.pricePaise) ||
    product.pricePaise <= 0 ||
    product.mrpPaise < product.pricePaise
  ) {
    issues.push("Invalid pricePaise or mrpPaise");
    return {
      productId: product.id,
      slug: product.slug,
      status: "Invalid product",
      purchasable: false,
      issues,
    };
  }

  if (!product.imageUrl || !product.images[0]?.licenceInfo) {
    issues.push("Missing product image or image licence provenance");
    return {
      productId: product.id,
      slug: product.slug,
      status: "Missing image",
      purchasable: false,
      issues,
    };
  }

  if (!product.variants || product.variants.length === 0) {
    issues.push("Missing size variant definitions");
    return {
      productId: product.id,
      slug: product.slug,
      status: "Missing product information",
      purchasable: false,
      issues,
    };
  }

  if (!product.sourceUrl && !product.isDemo) {
    issues.push("Missing external source URL for non-demo record");
    return {
      productId: product.id,
      slug: product.slug,
      status: "Unavailable source",
      purchasable: true,
      issues,
    };
  }

  const hasUnknownStock = product.variants.some(
    (v) => v.availabilityStatus === "unknown"
  );
  const missingSizeChart =
    product.category !== "Accessories" &&
    product.category !== "Footwear" &&
    product.variants.every((v) => v.chestCm === null && v.waistCm === null);

  if (product.isDemo || hasUnknownStock || missingSizeChart || !product.sourceUrl) {
    if (product.isDemo) issues.push("Demonstration record (not live Myntra feed)");
    if (hasUnknownStock) issues.push("Some variants have unknown stock");
    if (missingSizeChart) issues.push("Missing garment size-chart measurements");
    return {
      productId: product.id,
      slug: product.slug,
      status: "Partially verified",
      purchasable: true,
      issues,
    };
  }

  return {
    productId: product.id,
    slug: product.slug,
    status: "Verified",
    purchasable: true,
    issues: [],
  };
}

export function generateCatalogueQualityReport(
  products: Product[]
): CatalogueQualityReport {
  const statusCounts: Record<QualityStatus, number> = {
    Verified: 0,
    "Partially verified": 0,
    "Missing product information": 0,
    "Missing image": 0,
    "Unavailable source": 0,
    "Invalid product": 0,
  };
  const departmentCoverage: Record<string, number> = {};
  const categoryCoverage: Record<string, number> = {};
  const checks: ProductQualityCheck[] = [];

  let verifiedCount = 0;
  let demoCount = 0;
  let purchasableCount = 0;

  for (const p of products) {
    const check = validateCatalogueProduct(p);
    checks.push(check);
    statusCounts[check.status]++;
    if (!p.isDemo && check.status === "Verified") verifiedCount++;
    if (p.isDemo) demoCount++;
    if (check.purchasable) purchasableCount++;

    const dept = p.department ?? "Unisex";
    departmentCoverage[dept] = (departmentCoverage[dept] ?? 0) + 1;
    categoryCoverage[p.category] = (categoryCoverage[p.category] ?? 0) + 1;
  }

  return {
    totalProducts: products.length,
    verifiedCount,
    demoCount,
    purchasableCount,
    statusCounts,
    departmentCoverage,
    categoryCoverage,
    checks,
  };
}
