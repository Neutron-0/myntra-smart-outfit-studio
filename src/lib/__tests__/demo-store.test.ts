import { describe, expect, it } from "vitest";
import {
  computeDemoInsights,
  createEmptyDemoStore,
  DEMO_STORE_KEY,
  readDemoStore,
  writeDemoStore,
} from "../demo-store";
import { DEV_PREVIEW_CATALOGUE } from "../dev-preview-catalogue";

describe("Client-Side Demo Store Persistence & Analytics", () => {
  it("handles empty, corrupt JSON, version mismatch, and throwing storage safely", () => {
    expect(readDemoStore(null).version).toBe(1);

    const corruptStorage = {
      getItem: () => "{not-valid-json",
    };
    expect(readDemoStore(corruptStorage).cart).toHaveLength(0);

    const oldVersionStorage = {
      getItem: () => JSON.stringify({ version: 999, cart: [{ bad: true }] }),
    };
    expect(readDemoStore(oldVersionStorage).cart).toHaveLength(0);

    const throwingStorage = {
      getItem: () => {
        throw new Error("SecurityError");
      },
      setItem: () => {
        throw new Error("QuotaExceededError");
      },
    };
    expect(readDemoStore(throwingStorage).orders).toHaveLength(0);
    expect(writeDemoStore(createEmptyDemoStore(), throwingStorage)).toBe(false);
  });

  it("round-trips demo store state and computes local insights accurately", () => {
    const memory = new Map<string, string>();
    const storage = {
      getItem: (k: string) => memory.get(k) ?? null,
      setItem: (k: string, v: string) => {
        memory.set(k, v);
      },
    };

    const state = createEmptyDemoStore();
    const top = DEV_PREVIEW_CATALOGUE[0];
    state.savedOutfits.push({
      id: "o1",
      shareCode: "LOCAL-1",
      title: "Test Look",
      occasion: "Casual",
      topId: top.id,
      bottomId: null,
      footwearId: null,
      accessoryId: null,
      savesCount: 3,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    state.feedback.push({
      id: "f1",
      orderId: "ord-1",
      orderItemId: "item-1",
      productId: top.id,
      productName: top.name,
      productBrand: top.brand,
      productCategory: top.category,
      selectedSize: "M",
      fitRating: "Runs Small",
      outcome: "Exchange",
      returnReason: "Size Too Tight",
      comment: "",
      createdAt: new Date().toISOString(),
    });

    expect(writeDemoStore(state, storage)).toBe(true);
    expect(memory.has(DEMO_STORE_KEY)).toBe(true);

    const reloaded = readDemoStore(storage);
    const insights = computeDemoInsights(reloaded, DEV_PREVIEW_CATALOGUE);
    expect(insights.hasData).toBe(true);
    expect(insights.kpis.totalSavedOutfits).toBe(3);
    expect(insights.kpis.totalFeedback).toBe(1);
    expect(insights.kpis.returnExchangeRate).toBe(100);
    expect(insights.topSizingIssues[0].issue).toBe("Runs Small");
  });
});
