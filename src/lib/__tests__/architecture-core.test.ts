import { describe, expect, it } from "vitest";
import { loadServerConfig } from "@/lib/configuration/env";
import {
  aggregateFitFeedbackInsights,
  computeFeedbackSkew,
} from "@/modules/analytics/domain/aggregation";
import { DemoProductRepository } from "@/modules/catalogue/repositories/demo-product-repository";
import { calculateOrderTotalsPaise } from "@/modules/commerce/domain/pricing";

describe("Commerce Pricing Domain", () => {
  it("calculates exact integer-paise subtotal, OUTFIT15 discount, and total", () => {
    const res = calculateOrderTotalsPaise(
      [
        { unitPricePaise: 149900, quantity: 2 },
        { unitPricePaise: 250000, quantity: 1 },
      ],
      "outfit15"
    );
    expect(res.subtotalPaise).toBe(549800);
    expect(res.discountPaise).toBe(Math.round(549800 * 0.15));
    expect(res.totalPaise).toBe(549800 - res.discountPaise);
    expect(res.appliedCoupon?.code).toBe("OUTFIT15");
    expect(res.couponError).toBeNull();
  });

  it("supports MYNTRA10 and flags invalid coupons without applying discount", () => {
    const valid = calculateOrderTotalsPaise(
      [{ unitPricePaise: 100000, quantity: 1 }],
      "MYNTRA10"
    );
    expect(valid.discountPaise).toBe(10000);
    expect(valid.totalPaise).toBe(90000);

    const invalid = calculateOrderTotalsPaise(
      [{ unitPricePaise: 100000, quantity: 1 }],
      "FAKE99"
    );
    expect(invalid.discountPaise).toBe(0);
    expect(invalid.appliedCoupon).toBeNull();
    expect(invalid.couponError).toContain("FAKE99");
  });

  it("rejects negative or non-integer prices and non-positive quantities", () => {
    expect(() =>
      calculateOrderTotalsPaise([{ unitPricePaise: -100, quantity: 1 }])
    ).toThrow();
    expect(() =>
      calculateOrderTotalsPaise([{ unitPricePaise: 100.5, quantity: 1 }])
    ).toThrow();
    expect(() =>
      calculateOrderTotalsPaise([{ unitPricePaise: 1000, quantity: 0 }])
    ).toThrow();
  });
});

describe("Environment & Data-Source Configuration", () => {
  it("defaults to demo mode when Supabase env vars are absent", () => {
    const cfg = loadServerConfig({ NODE_ENV: "development" });
    expect(cfg.dataSourceMode).toBe("demo");
    expect(cfg.appMode).toBe("demo");
    expect(cfg.supabaseConfigured).toBe(false);
    expect(cfg.issues).toHaveLength(0);
  });

  it("reports misconfiguration when DATA_SOURCE_MODE=supabase lacks credentials", () => {
    const cfg = loadServerConfig({
      NODE_ENV: "production",
      NEXT_PUBLIC_DATA_SOURCE_MODE: "supabase",
    });
    expect(cfg.dataSourceMode).toBe("supabase");
    expect(cfg.supabaseConfigured).toBe(false);
    expect(cfg.issues.length).toBeGreaterThan(0);
  });

  it("reports incomplete config when only URL is provided", () => {
    const cfg = loadServerConfig({
      NODE_ENV: "development",
      NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
    });
    expect(cfg.supabaseConfigured).toBe(false);
    expect(cfg.issues.some((i) => i.includes("Incomplete Supabase"))).toBe(true);
  });

  it("activates production supabase mode when valid credentials are present", () => {
    const cfg = loadServerConfig({
      NODE_ENV: "production",
      NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon-key-placeholder",
      SUPABASE_SERVICE_ROLE_KEY: "service-role-placeholder",
    });
    expect(cfg.dataSourceMode).toBe("supabase");
    expect(cfg.appMode).toBe("production");
    expect(cfg.supabaseConfigured).toBe(true);
    expect(cfg.hasServiceRoleKey).toBe(true);
    expect(cfg.issues).toHaveLength(0);
  });
});

describe("Analytics Aggregation Domain", () => {
  it("scopes feedback skew to selectedSize when provided", () => {
    const skewAll = computeFeedbackSkew([
      { fitRating: "Runs Small", selectedSize: "M" },
      { fitRating: "Runs Small", selectedSize: "M" },
      { fitRating: "Runs Large", selectedSize: "L" },
    ]);
    expect(skewAll).toEqual({ runsSmallCount: 2, runsLargeCount: 1, totalCount: 3 });

    const skewL = computeFeedbackSkew(
      [
        { fitRating: "Runs Small", selectedSize: "M" },
        { fitRating: "Runs Small", selectedSize: "M" },
        { fitRating: "Runs Large", selectedSize: "L" },
      ],
      { selectedSize: "L" }
    );
    expect(skewL).toEqual({ runsSmallCount: 0, runsLargeCount: 1, totalCount: 1 });
  });

  it("aggregates sizing issues, return reasons, and product fit health", () => {
    const agg = aggregateFitFeedbackInsights([
      {
        productId: "p1",
        productName: "Linen Shirt",
        productBrand: "Demo",
        productCategory: "Tops",
        fitRating: "Runs Small",
        outcome: "Exchange",
        returnReason: "Tight across chest",
      },
      {
        productId: "p1",
        productName: "Linen Shirt",
        productBrand: "Demo",
        productCategory: "Tops",
        fitRating: "Perfect Fit",
        outcome: "Keep",
        returnReason: "None",
      },
    ]);
    expect(agg.topSizingIssues).toEqual([
      { issue: "Runs Small", count: 1, percentage: 100 },
    ]);
    expect(agg.returnReasons).toEqual([
      { reason: "Tight across chest", count: 1 },
    ]);
    expect(agg.productFitHealth[0]).toMatchObject({
      productId: "p1",
      totalFeedback: 2,
      issueCount: 1,
      returnRate: 50,
    });
  });
});

describe("DemoProductRepository", () => {
  const repo = new DemoProductRepository();

  it("filters accurately by department and paginates results", async () => {
    const men = await repo.listProducts({ department: "Men" });
    expect(men.total).toBe(12);
    expect(men.items.every((p) => p.department === "Men")).toBe(true);

    const womenPage = await repo.listProducts({
      department: "Women",
      limit: 4,
      offset: 0,
    });
    expect(womenPage.total).toBe(10);
    expect(womenPage.items).toHaveLength(4);
    expect(womenPage.hasMore).toBe(true);
  });

  it("returns null for unknown product IDs", async () => {
    expect(await repo.getProductById("does-not-exist")).toBeNull();
  });
});
