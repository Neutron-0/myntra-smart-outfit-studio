import type { DatabaseSync } from "node:sqlite";
import { mapProductRow } from "./db";
import type { FeedbackSkew } from "./size-advisor";
import type {
  Category,
  InsightsSummary,
  Occasion,
  OrderItemRecord,
  OrderRecord,
  OutfitRecord,
  Product,
} from "./types";

export function queryProducts(
  db: DatabaseSync,
  filters: {
    category?: string | null;
    occasion?: string | null;
    minPrice?: number | null;
    maxPrice?: number | null;
    size?: string | null;
    q?: string | null;
    sort?: string | null;
  } = {}
): Product[] {
  const rows = db.prepare("SELECT * FROM products").all() as Record<
    string,
    unknown
  >[];
  let items = rows.map(mapProductRow);

  if (filters.category && filters.category !== "All") {
    items = items.filter((p) => p.category === filters.category);
  }
  if (filters.occasion && filters.occasion !== "All") {
    items = items.filter((p) => p.occasion === filters.occasion);
  }
  if (typeof filters.minPrice === "number" && !Number.isNaN(filters.minPrice)) {
    items = items.filter((p) => p.price >= filters.minPrice!);
  }
  if (typeof filters.maxPrice === "number" && !Number.isNaN(filters.maxPrice)) {
    items = items.filter((p) => p.price <= filters.maxPrice!);
  }
  if (filters.size && filters.size !== "All") {
    items = items.filter((p) =>
      p.sizes.includes(filters.size as Product["sizes"][number])
    );
  }
  if (filters.q && filters.q.trim()) {
    const q = filters.q.trim().toLowerCase();
    items = items.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.color.toLowerCase().includes(q) ||
        p.fabric.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q))
    );
  }

  switch (filters.sort) {
    case "price_asc":
      items.sort((a, b) => a.price - b.price);
      break;
    case "price_desc":
      items.sort((a, b) => b.price - a.price);
      break;
    case "rating":
      items.sort((a, b) => b.rating - a.rating || b.ratingCount - a.ratingCount);
      break;
    default:
      items.sort((a, b) => b.ratingCount - a.ratingCount);
  }

  return items;
}

export function getProductFeedbackSkew(
  db: DatabaseSync,
  productId: number
): FeedbackSkew {
  const rows = db
    .prepare("SELECT fit_rating FROM fit_feedback WHERE product_id = ?")
    .all(productId) as Array<{ fit_rating: string }>;

  let runsSmallCount = 0;
  let runsLargeCount = 0;
  for (const r of rows) {
    if (r.fit_rating === "Runs Small" || r.fit_rating === "Too Short") {
      runsSmallCount++;
    } else if (r.fit_rating === "Runs Large" || r.fit_rating === "Too Long") {
      runsLargeCount++;
    }
  }
  return { runsSmallCount, runsLargeCount, totalCount: rows.length };
}

export function hydrateOutfit(
  db: DatabaseSync,
  row: Record<string, unknown>
): OutfitRecord {
  const getProd = (id: unknown): Product | null => {
    if (!id) return null;
    const p = db
      .prepare("SELECT * FROM products WHERE id = ?")
      .get(Number(id)) as Record<string, unknown> | undefined;
    return p ? mapProductRow(p) : null;
  };

  return {
    id: Number(row.id),
    shareCode: String(row.share_code),
    title: String(row.title),
    occasion: row.occasion as Occasion,
    creatorName: String(row.creator_name),
    topId: row.top_id ? Number(row.top_id) : null,
    bottomId: row.bottom_id ? Number(row.bottom_id) : null,
    footwearId: row.footwear_id ? Number(row.footwear_id) : null,
    accessoryId: row.accessory_id ? Number(row.accessory_id) : null,
    totalPrice: Number(row.total_price),
    savesCount: Number(row.saves_count),
    createdAt: String(row.created_at),
    items: {
      top: getProd(row.top_id),
      bottom: getProd(row.bottom_id),
      footwear: getProd(row.footwear_id),
      accessory: getProd(row.accessory_id),
    },
  };
}

export function queryOrders(db: DatabaseSync): OrderRecord[] {
  const orderRows = db
    .prepare("SELECT * FROM orders ORDER BY id DESC")
    .all() as Record<string, unknown>[];

  return orderRows.map((o) => {
    const itemRows = db
      .prepare(
        `SELECT oi.*, p.name AS product_name, p.brand AS product_brand,
                p.category AS product_category, p.color_hex AS product_color_hex,
                p.image_url AS product_image_url,
                EXISTS(
                  SELECT 1 FROM fit_feedback ff
                  WHERE ff.order_id = oi.order_id AND ff.product_id = oi.product_id
                ) AS feedback_submitted
         FROM order_items oi
         JOIN products p ON p.id = oi.product_id
         WHERE oi.order_id = ?`
      )
      .all(Number(o.id)) as Record<string, unknown>[];

    const items: OrderItemRecord[] = itemRows.map((it) => ({
      id: Number(it.id),
      orderId: Number(it.order_id),
      productId: Number(it.product_id),
      productName: String(it.product_name),
      productBrand: String(it.product_brand),
      productCategory: it.product_category as Category,
      productColorHex: String(it.product_color_hex),
      productImageUrl: String(it.product_image_url),
      selectedSize: it.selected_size as OrderItemRecord["selectedSize"],
      quantity: Number(it.quantity),
      unitPrice: Number(it.unit_price),
      recommendedSize: it.recommended_size ? String(it.recommended_size) : null,
      fitConfidence: it.fit_confidence ? Number(it.fit_confidence) : null,
      feedbackSubmitted: Boolean(it.feedback_submitted),
    }));

    return {
      id: Number(o.id),
      orderNumber: String(o.order_number),
      customerName: String(o.customer_name),
      customerEmail: String(o.customer_email),
      addressSummary: String(o.address_summary),
      couponCode: o.coupon_code ? String(o.coupon_code) : null,
      subtotal: Number(o.subtotal),
      discount: Number(o.discount),
      total: Number(o.total),
      status: String(o.status),
      createdAt: String(o.created_at),
      items,
    };
  });
}

export function queryInsights(db: DatabaseSync): InsightsSummary {
  const orderStats = db
    .prepare("SELECT COUNT(*) AS count FROM orders")
    .get() as { count: number };
  const outfitStats = db
    .prepare("SELECT COALESCE(SUM(saves_count), 0) AS totalSaves FROM outfits")
    .get() as { totalSaves: number };
  const avgConfRow = db
    .prepare(
      "SELECT COALESCE(AVG(fit_confidence), 89) AS avgConf FROM order_items WHERE fit_confidence IS NOT NULL"
    )
    .get() as { avgConf: number };

  const feedbackRows = db
    .prepare(
      `SELECT ff.*, p.name AS product_name, p.brand AS product_brand, p.category AS product_category
       FROM fit_feedback ff
       JOIN products p ON p.id = ff.product_id`
    )
    .all() as Array<{
    product_id: number;
    product_name: string;
    product_brand: string;
    product_category: Category;
    fit_rating: string;
    outcome: string;
    return_reason: string;
  }>;

  const totalFeedback = feedbackRows.length;
  const nonKeepCount = feedbackRows.filter((f) => f.outcome !== "Keep").length;
  const returnExchangeRate =
    totalFeedback > 0 ? Math.round((nonKeepCount / totalFeedback) * 100) : 0;

  // Top sizing issues
  const issueMap = new Map<string, number>();
  for (const f of feedbackRows) {
    if (f.fit_rating !== "Perfect Fit") {
      issueMap.set(f.fit_rating, (issueMap.get(f.fit_rating) ?? 0) + 1);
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

  // Return reasons
  const reasonMap = new Map<string, number>();
  for (const f of feedbackRows) {
    if (f.outcome !== "Keep") {
      reasonMap.set(f.return_reason, (reasonMap.get(f.return_reason) ?? 0) + 1);
    }
  }
  const returnReasons = Array.from(reasonMap.entries())
    .map(([reason, count]) => ({ reason, count }))
    .sort((a, b) => b.count - a.count);

  // Product fit health
  const prodMap = new Map<
    number,
    {
      productId: number;
      productName: string;
      brand: string;
      category: Category;
      totalFeedback: number;
      issueCount: number;
      nonKeepCount: number;
      issues: Map<string, number>;
    }
  >();

  for (const f of feedbackRows) {
    let entry = prodMap.get(f.product_id);
    if (!entry) {
      entry = {
        productId: f.product_id,
        productName: f.product_name,
        brand: f.product_brand,
        category: f.product_category,
        totalFeedback: 0,
        issueCount: 0,
        nonKeepCount: 0,
        issues: new Map(),
      };
      prodMap.set(f.product_id, entry);
    }
    entry.totalFeedback++;
    if (f.fit_rating !== "Perfect Fit") {
      entry.issueCount++;
      entry.issues.set(f.fit_rating, (entry.issues.get(f.fit_rating) ?? 0) + 1);
    }
    if (f.outcome !== "Keep") {
      entry.nonKeepCount++;
    }
  }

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

  // Most saved outfits
  const outfitRows = db
    .prepare("SELECT * FROM outfits ORDER BY saves_count DESC, id DESC LIMIT 6")
    .all() as Record<string, unknown>[];
  const mostSavedOutfits = outfitRows.map((row) => hydrateOutfit(db, row));

  return {
    kpis: {
      totalOrders: orderStats.count,
      totalFeedback,
      avgFitConfidence: Math.round(avgConfRow.avgConf),
      returnExchangeRate,
      totalSavedOutfits: outfitStats.totalSaves,
    },
    mostSavedOutfits,
    topSizingIssues,
    productFitHealth,
    returnReasons,
  };
}
