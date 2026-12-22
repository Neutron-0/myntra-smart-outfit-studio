import type { FeedbackSkew } from "@/lib/size-advisor";
import type {
  Category,
  FeedbackOutcome,
  FitRating,
  InsightsSummary,
  OutfitRecord,
} from "@/lib/types";

export interface FeedbackAggregateRecord {
  productId: string;
  productName: string;
  productBrand: string;
  productCategory: Category;
  selectedSize?: string;
  fitRating: FitRating | string;
  outcome: FeedbackOutcome | string;
  returnReason: string;
}

/**
 * Pure domain calculation of directional fit skew from historical feedback.
 * Optionally filters by selectedSize so unrelated garment sizes are not mixed.
 */
export function computeFeedbackSkew(
  rows: Array<{ fitRating: string; selectedSize?: string }>,
  options: { selectedSize?: string } = {}
): FeedbackSkew {
  const scoped = options.selectedSize
    ? rows.filter((r) => !r.selectedSize || r.selectedSize === options.selectedSize)
    : rows;

  let runsSmallCount = 0;
  let runsLargeCount = 0;

  for (const r of scoped) {
    if (r.fitRating === "Runs Small" || r.fitRating === "Too Short") {
      runsSmallCount++;
    } else if (r.fitRating === "Runs Large" || r.fitRating === "Too Long") {
      runsLargeCount++;
    }
  }

  return { runsSmallCount, runsLargeCount, totalCount: scoped.length };
}

/**
 * Shared insights aggregation used by both Demo store and PostgreSQL repository.
 * Eliminates duplicate issue/reason/product-health computation loops.
 */
export function aggregateFitFeedbackInsights(
  feedbackRows: FeedbackAggregateRecord[]
): Pick<
  InsightsSummary,
  "topSizingIssues" | "returnReasons" | "productFitHealth"
> {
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

  for (const f of feedbackRows) {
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
        returnRate:
          p.totalFeedback > 0
            ? Math.round((p.nonKeepCount / p.totalFeedback) * 100)
            : 0,
      };
    })
    .sort((a, b) => b.returnRate - a.returnRate || b.issueCount - a.issueCount);

  return {
    topSizingIssues,
    returnReasons,
    productFitHealth,
  };
}

export function buildInsightsSummary(input: {
  totalOrders: number;
  totalFeedback: number;
  avgFitConfidence: number | null;
  returnExchangeRate: number | null;
  totalSavedOutfits: number;
  mostSavedOutfits: OutfitRecord[];
  feedbackRows: FeedbackAggregateRecord[];
}): InsightsSummary {
  const { topSizingIssues, returnReasons, productFitHealth } =
    aggregateFitFeedbackInsights(input.feedbackRows);

  return {
    hasData:
      input.totalOrders > 0 ||
      input.totalFeedback > 0 ||
      input.mostSavedOutfits.length > 0,
    kpis: {
      totalOrders: input.totalOrders,
      totalFeedback: input.totalFeedback,
      avgFitConfidence: input.totalOrders > 0 ? input.avgFitConfidence : null,
      returnExchangeRate:
        input.totalFeedback > 0 ? input.returnExchangeRate : null,
      totalSavedOutfits: input.totalSavedOutfits,
    },
    mostSavedOutfits: input.mostSavedOutfits,
    topSizingIssues,
    productFitHealth,
    returnReasons,
  };
}
