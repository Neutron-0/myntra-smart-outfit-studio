import type { FeedbackSkew } from "@/lib/size-advisor";
import type { InsightsSummary } from "@/lib/types";

export interface InsightsRepository {
  readonly sourceName: "demo" | "supabase";
  getStoreInsights(): Promise<InsightsSummary>;
  getProductFeedbackSkew(
    productId: string,
    selectedSize?: string
  ): Promise<FeedbackSkew>;
}
