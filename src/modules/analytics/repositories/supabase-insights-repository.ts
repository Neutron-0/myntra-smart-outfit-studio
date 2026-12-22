import type { SupabaseClient } from "@supabase/supabase-js";
import {
  getPgProductFeedbackSkew,
  queryPgInsights,
} from "@/lib/pg-queries";
import type { FeedbackSkew } from "@/lib/size-advisor";
import type { InsightsSummary } from "@/lib/types";
import type { InsightsRepository } from "./insights-repository";

export class SupabaseInsightsRepository implements InsightsRepository {
  readonly sourceName = "supabase" as const;

  constructor(private readonly supabase: SupabaseClient) {}

  async getStoreInsights(): Promise<InsightsSummary> {
    return queryPgInsights(this.supabase);
  }

  async getProductFeedbackSkew(
    productId: string,
    selectedSize?: string
  ): Promise<FeedbackSkew> {
    return getPgProductFeedbackSkew(this.supabase, productId, selectedSize);
  }
}
