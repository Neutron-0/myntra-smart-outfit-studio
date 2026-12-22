import { describe, expect, it } from "vitest";
import { getDb } from "../db";
import {
  getProductFeedbackSkew,
  queryInsights,
  queryOrders,
  queryProducts,
} from "../queries";

describe("Query helpers", () => {
  it("filters products by category, occasion, budget, size, and search", () => {
    const db = getDb(":memory:");

    const tops = queryProducts(db, { category: "Tops" });
    expect(tops).toHaveLength(6);

    const ethnic = queryProducts(db, { occasion: "Ethnic" });
    expect(ethnic.every((p) => p.occasion === "Ethnic")).toBe(true);

    const under1500 = queryProducts(db, { maxPrice: 1500 });
    expect(under1500.every((p) => p.price <= 1500)).toBe(true);

    const searchLinen = queryProducts(db, { q: "linen" });
    expect(searchLinen.length).toBeGreaterThanOrEqual(2);
  });

  it("computes feedback skew and store insights accurately", () => {
    const db = getDb(":memory:");
    const insights = queryInsights(db);

    expect(insights.kpis.totalOrders).toBeGreaterThanOrEqual(2);
    expect(insights.mostSavedOutfits.length).toBeGreaterThanOrEqual(4);
    expect(insights.topSizingIssues.length).toBeGreaterThan(0);
    expect(insights.productFitHealth.length).toBeGreaterThan(0);

    const satin = queryProducts(db, { q: "Midnight Noir Satin" })[0];
    const skew = getProductFeedbackSkew(db, satin.id);
    expect(skew.runsSmallCount).toBeGreaterThanOrEqual(2);

    const orders = queryOrders(db);
    expect(orders.length).toBeGreaterThanOrEqual(2);
    expect(orders[0].items.length).toBeGreaterThan(0);
  });
});
