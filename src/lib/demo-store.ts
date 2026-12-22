import type {
  AvailabilityStatus,
  CartItem,
  Category,
  FeedbackOutcome,
  FitProfile,
  FitRating,
  InsightsSummary,
  Occasion,
  OrderRecord,
  OutfitRecord,
  Product,
  SizeCode,
} from "./types";

export const DEMO_STORE_KEY = "myntra_studio_demo_store";
export const DEMO_STORE_VERSION = 1;

export interface DemoSavedOutfit {
  id: string;
  shareCode: string;
  title: string;
  occasion: Occasion;
  topId: string | null;
  bottomId: string | null;
  footwearId: string | null;
  accessoryId: string | null;
  savesCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface DemoFitFeedback {
  id: string;
  orderId: string;
  orderItemId: string;
  productId: string;
  productName: string;
  productBrand: string;
  productCategory: Category;
  selectedSize: SizeCode;
  fitRating: FitRating;
  outcome: FeedbackOutcome;
  returnReason: string;
  comment: string;
  createdAt: string;
}

export interface VariantStockOverride {
  stockQty: number;
  availabilityStatus: AvailabilityStatus;
}

export type InventoryOverridesMap = Record<string, VariantStockOverride>;

export interface DemoStoreState {
  version: number;
  cart: CartItem[];
  wishlist: Product[];
  fitProfile: FitProfile | null;
  outfitDraftIds: {
    topId: string | null;
    bottomId: string | null;
    footwearId: string | null;
    accessoryId: string | null;
  };
  savedOutfits: DemoSavedOutfit[];
  orders: OrderRecord[];
  feedback: DemoFitFeedback[];
  recentlyViewedIds: string[];
  inventoryOverrides: InventoryOverridesMap;
}

export function makeVariantStockKey(productId: string, sizeCode: SizeCode): string {
  return `${productId}::${sizeCode}`;
}

export function applyInventoryOverrides(
  product: Product,
  overrides: InventoryOverridesMap
): Product {
  if (!overrides || Object.keys(overrides).length === 0) return product;
  let changed = false;
  const variants = product.variants.map((v) => {
    const ov = overrides[makeVariantStockKey(product.id, v.sizeCode)];
    if (!ov) return v;
    changed = true;
    return {
      ...v,
      stockQty: ov.stockQty,
      availabilityStatus: ov.availabilityStatus,
    };
  });
  if (!changed) return product;
  const sizes = variants
    .filter((v) => v.availabilityStatus !== "out_of_stock" && v.stockQty !== 0)
    .map((v) => v.sizeCode);
  return { ...product, variants, sizes };
}

export function decrementInventoryForOrder(
  overrides: InventoryOverridesMap,
  items: CartItem[]
):
  | { ok: true; nextOverrides: InventoryOverridesMap }
  | { ok: false; error: string } {
  const next: InventoryOverridesMap = { ...overrides };

  for (const item of items) {
    const liveProduct = applyInventoryOverrides(item.product, next);
    const variant = liveProduct.variants.find(
      (v) => v.sizeCode === item.selectedSize
    );
    if (!variant) continue;

    if (variant.availabilityStatus === "out_of_stock") {
      return {
        ok: false,
        error: `${item.product.name} (${item.selectedSize}) is out of stock.`,
      };
    }

    if (typeof variant.stockQty === "number") {
      if (variant.stockQty < item.quantity) {
        return {
          ok: false,
          error: `Only ${variant.stockQty} left for ${item.product.name} (${item.selectedSize}).`,
        };
      }
      const remaining = Math.max(0, variant.stockQty - item.quantity);
      next[makeVariantStockKey(item.product.id, item.selectedSize)] = {
        stockQty: remaining,
        availabilityStatus: remaining <= 0 ? "out_of_stock" : "in_stock",
      };
    }
  }

  return { ok: true, nextOverrides: next };
}

export function createEmptyDemoStore(): DemoStoreState {
  return {
    version: DEMO_STORE_VERSION,
    cart: [],
    wishlist: [],
    fitProfile: null,
    outfitDraftIds: {
      topId: null,
      bottomId: null,
      footwearId: null,
      accessoryId: null,
    },
    savedOutfits: [],
    orders: [],
    feedback: [],
    recentlyViewedIds: [],
    inventoryOverrides: {},
  };
}

export function readDemoStore(
  storage: Pick<Storage, "getItem"> | null | undefined = typeof window !==
  "undefined"
    ? window.localStorage
    : null
): DemoStoreState {
  if (!storage) return createEmptyDemoStore();
  try {
    const raw = storage.getItem(DEMO_STORE_KEY);
    if (!raw) return createEmptyDemoStore();
    const parsed = JSON.parse(raw) as Partial<DemoStoreState>;
    if (!parsed || parsed.version !== DEMO_STORE_VERSION) {
      return createEmptyDemoStore();
    }
    const base = createEmptyDemoStore();
    return {
      version: DEMO_STORE_VERSION,
      cart: Array.isArray(parsed.cart) ? parsed.cart : base.cart,
      wishlist: Array.isArray(parsed.wishlist) ? parsed.wishlist : base.wishlist,
      fitProfile: parsed.fitProfile ?? null,
      outfitDraftIds: parsed.outfitDraftIds ?? base.outfitDraftIds,
      savedOutfits: Array.isArray(parsed.savedOutfits)
        ? parsed.savedOutfits
        : base.savedOutfits,
      orders: Array.isArray(parsed.orders) ? parsed.orders : base.orders,
      feedback: Array.isArray(parsed.feedback) ? parsed.feedback : base.feedback,
      recentlyViewedIds: Array.isArray(parsed.recentlyViewedIds)
        ? parsed.recentlyViewedIds
        : base.recentlyViewedIds,
      inventoryOverrides:
        parsed.inventoryOverrides &&
        typeof parsed.inventoryOverrides === "object" &&
        !Array.isArray(parsed.inventoryOverrides)
          ? parsed.inventoryOverrides
          : base.inventoryOverrides,
    };
  } catch {
    return createEmptyDemoStore();
  }
}

export function writeDemoStore(
  state: DemoStoreState,
  storage: Pick<Storage, "setItem"> | null | undefined = typeof window !==
  "undefined"
    ? window.localStorage
    : null
): boolean {
  if (!storage) return false;
  try {
    storage.setItem(
      DEMO_STORE_KEY,
      JSON.stringify({ ...state, version: DEMO_STORE_VERSION })
    );
    return true;
  } catch {
    return false;
  }
}

export function computeDemoInsights(
  state: DemoStoreState,
  catalogue: Product[]
): InsightsSummary {
  const byId = new Map(catalogue.map((p) => [p.id, p]));

  const mostSavedOutfits: OutfitRecord[] = [...state.savedOutfits]
    .sort((a, b) => b.savesCount - a.savesCount)
    .slice(0, 6)
    .map((o) => {
      const top = o.topId ? byId.get(o.topId) ?? null : null;
      const bottom = o.bottomId ? byId.get(o.bottomId) ?? null : null;
      const footwear = o.footwearId ? byId.get(o.footwearId) ?? null : null;
      const accessory = o.accessoryId ? byId.get(o.accessoryId) ?? null : null;
      const totalPrice = [top, bottom, footwear, accessory].reduce(
        (sum, item) => sum + (item ? item.price : 0),
        0
      );
      return {
        id: o.id,
        shareCode: o.shareCode,
        title: o.title,
        occasion: o.occasion,
        ownerId: "local-demo-user",
        isPublic: false,
        savesCount: o.savesCount,
        createdAt: o.createdAt,
        totalPrice,
        items: { top, bottom, footwear, accessory },
      };
    });

  const totalOrders = state.orders.length;
  const totalFeedback = state.feedback.length;
  const totalSavedOutfits = state.savedOutfits.reduce(
    (s, o) => s + o.savesCount,
    0
  );

  const confValues = state.orders.flatMap((o) =>
    o.items
      .map((it) => it.fitConfidence)
      .filter((c): c is number => typeof c === "number")
  );
  const avgFitConfidence =
    confValues.length > 0
      ? Math.round(confValues.reduce((a, b) => a + b, 0) / confValues.length)
      : null;

  const nonKeepCount = state.feedback.filter((f) => f.outcome !== "Keep").length;
  const returnExchangeRate =
    totalFeedback > 0 ? Math.round((nonKeepCount / totalFeedback) * 100) : null;

  const issueMap = new Map<string, number>();
  const reasonMap = new Map<string, number>();
  const prodMap = new Map<
    string,
    {
      productId: string;
      productName: string;
      brand: string;
      category: Category;
      totalFeedback: number;
      issueCount: number;
      nonKeepCount: number;
      issues: Map<string, number>;
    }
  >();

  for (const f of state.feedback) {
    if (f.fitRating !== "Perfect Fit") {
      issueMap.set(f.fitRating, (issueMap.get(f.fitRating) ?? 0) + 1);
    }
    if (f.outcome !== "Keep") {
      reasonMap.set(f.returnReason, (reasonMap.get(f.returnReason) ?? 0) + 1);
    }
    let entry = prodMap.get(f.productId);
    if (!entry) {
      entry = {
        productId: f.productId,
        productName: f.productName,
        brand: f.productBrand,
        category: f.productCategory,
        totalFeedback: 0,
        issueCount: 0,
        nonKeepCount: 0,
        issues: new Map(),
      };
      prodMap.set(f.productId, entry);
    }
    entry.totalFeedback++;
    if (f.fitRating !== "Perfect Fit") {
      entry.issueCount++;
      entry.issues.set(f.fitRating, (entry.issues.get(f.fitRating) ?? 0) + 1);
    }
    if (f.outcome !== "Keep") {
      entry.nonKeepCount++;
    }
  }

  const totalIssues = Array.from(issueMap.values()).reduce((a, b) => a + b, 0);
  const topSizingIssues = Array.from(issueMap.entries())
    .map(([issue, count]) => ({
      issue,
      count,
      percentage: totalIssues > 0 ? Math.round((count / totalIssues) * 100) : 0,
    }))
    .sort((a, b) => b.count - a.count);

  const returnReasons = Array.from(reasonMap.entries())
    .map(([reason, count]) => ({ reason, count }))
    .sort((a, b) => b.count - a.count);

  const productFitHealth = Array.from(prodMap.values())
    .map((p) => {
      const topIssueEntry = Array.from(p.issues.entries()).sort(
        (a, b) => b[1] - a[1]
      )[0];
      return {
        productId: p.productId,
        productName: p.productName,
        brand: p.brand,
        category: p.category,
        totalFeedback: p.totalFeedback,
        issueCount: p.issueCount,
        topIssue: topIssueEntry ? topIssueEntry[0] : "None (True to Size)",
        returnRate: Math.round((p.nonKeepCount / p.totalFeedback) * 100),
      };
    })
    .sort((a, b) => b.returnRate - a.returnRate || b.issueCount - a.issueCount);

  return {
    hasData:
      totalOrders > 0 || totalFeedback > 0 || state.savedOutfits.length > 0,
    kpis: {
      totalOrders,
      totalFeedback,
      avgFitConfidence,
      returnExchangeRate,
      totalSavedOutfits,
    },
    mostSavedOutfits,
    topSizingIssues,
    productFitHealth,
    returnReasons,
  };
}
