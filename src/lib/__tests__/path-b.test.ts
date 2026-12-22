import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import {
  applyInventoryOverrides,
  decrementInventoryForOrder,
  makeVariantStockKey,
} from "../demo-store";
import { DEV_PREVIEW_CATALOGUE } from "../dev-preview-catalogue";
import { getMyntraRedirectTarget } from "../myntra-redirect";
import { calculateShippingQuote, isValidIndianPincode } from "../shipping";
import { GET as getShipping } from "@/app/api/shipping/route";

describe("Shipping, Delivery & Serviceability Engine", () => {
  it("validates Indian 6-digit pincodes accurately", () => {
    expect(isValidIndianPincode("560034")).toBe(true);
    expect(isValidIndianPincode("110001")).toBe(true);
    expect(isValidIndianPincode("012345")).toBe(false);
    expect(isValidIndianPincode("5600")).toBe(false);
    expect(isValidIndianPincode("abc123")).toBe(false);
  });

  it("applies free standard shipping above threshold and express/remote fees accurately", () => {
    const now = new Date("2026-12-22T00:00:00Z");

    const belowFree = calculateShippingQuote({
      pincode: "560034",
      subtotalPaise: 99900,
      deliveryMethod: "standard",
      now,
    });
    expect(belowFree.serviceable).toBe(true);
    expect(belowFree.zone).toBe("metro");
    expect(belowFree.shippingPaise).toBe(7900);
    expect(belowFree.amountToFreeShippingPaise).toBe(50000);

    const freeMetro = calculateShippingQuote({
      pincode: "560034",
      subtotalPaise: 199900,
      deliveryMethod: "standard",
      now,
    });
    expect(freeMetro.shippingPaise).toBe(0);
    expect(freeMetro.codAvailable).toBe(true);

    const expressRemote = calculateShippingQuote({
      pincode: "781001",
      subtotalPaise: 200000,
      deliveryMethod: "express",
      now,
    });
    expect(expressRemote.zone).toBe("remote");
    expect(expressRemote.shippingPaise).toBe(14900 + 4900);
    expect(expressRemote.codAvailable).toBe(false);

    const blocked = calculateShippingQuote({
      pincode: "999999",
      subtotalPaise: 100000,
      now,
    });
    expect(blocked.serviceable).toBe(false);

    const emptyCart = calculateShippingQuote({
      pincode: "560034",
      subtotalPaise: 0,
      deliveryMethod: "standard",
      now,
    });
    expect(emptyCart.note).toContain("Add items");
  });

  it("serves shipping quotes through /api/shipping without Supabase", async () => {
    const res = await getShipping(
      new NextRequest(
        "http://localhost/api/shipping?pincode=560034&subtotalPaise=120000&deliveryMethod=express"
      )
    );
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.serviceable).toBe(true);
    expect(json.shippingPaise).toBe(14900);
  });
});

describe("Myntra Redirect Target Builder", () => {
  it("uses verified myntra.com sourceUrl for non-demo items and search URL for demo items", () => {
    const verified = getMyntraRedirectTarget({
      name: "Slim Cotton Shirt",
      brand: "Roadster",
      color: "Navy",
      productType: "Casual Shirt",
      department: "Men",
      sourceUrl: "https://www.myntra.com/shirts/roadster/12345/buy",
      isDemo: false,
    });
    expect(verified.mode).toBe("product");
    expect(verified.url).toBe("https://www.myntra.com/shirts/roadster/12345/buy");

    const demo = getMyntraRedirectTarget({
      name: "Olive Linen Overshirt",
      brand: "Demo Studio",
      color: "Olive Green",
      productType: "Casual Shirt",
      department: "Men",
      sourceUrl: "https://evil.example.com/phish",
      isDemo: true,
    });
    expect(demo.mode).toBe("search");
    expect(demo.url).toMatch(/^https:\/\/www\.myntra\.com\//);
  });
});

describe("Live Local Inventory Decrement & Stock Enforcement", () => {
  it("decrements stock, flips status to out_of_stock at 0, and rejects overselling", () => {
    const product = DEV_PREVIEW_CATALOGUE[0]; // DEMO-M-TOP-01, L has stockQty: 4
    const targetVariant = product.variants.find((v) => v.sizeCode === "L")!;
    expect(targetVariant.stockQty).toBe(4);

    const tooMany = decrementInventoryForOrder({}, [
      { product, selectedSize: "L", quantity: 5 },
    ]);
    expect(tooMany.ok).toBe(false);

    const exact = decrementInventoryForOrder({}, [
      { product, selectedSize: "L", quantity: 4 },
    ]);
    expect(exact.ok).toBe(true);
    if (!exact.ok) return;

    const key = makeVariantStockKey(product.id, "L");
    expect(exact.nextOverrides[key]).toEqual({
      stockQty: 0,
      availabilityStatus: "out_of_stock",
    });

    const liveProduct = applyInventoryOverrides(product, exact.nextOverrides);
    expect(liveProduct.sizes).not.toContain("L");

    // Inconsistent override with stockQty: 0 should still exclude size
    const zeroQtyProduct = applyInventoryOverrides(product, {
      [makeVariantStockKey(product.id, "M")]: {
        stockQty: 0,
        availabilityStatus: "in_stock",
      },
    });
    expect(zeroQtyProduct.sizes).not.toContain("M");
  });
});
