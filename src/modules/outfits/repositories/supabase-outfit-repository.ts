import crypto from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { queryPgOutfits } from "@/lib/pg-queries";
import type { OutfitRecord } from "@/lib/types";
import type {
  CreateOutfitInput,
  OutfitRepository,
} from "./outfit-repository";

export class SupabaseOutfitRepository implements OutfitRepository {
  readonly sourceName = "supabase" as const;

  constructor(private readonly supabase: SupabaseClient) {}

  async listOutfits(): Promise<OutfitRecord[]> {
    return queryPgOutfits(this.supabase);
  }

  async getByShareCode(shareCode: string): Promise<OutfitRecord | null> {
    const [outfit] = await queryPgOutfits(this.supabase, shareCode);
    return outfit ?? null;
  }

  async saveOutfit(
    _ownerId: string,
    input: CreateOutfitInput
  ): Promise<OutfitRecord> {
    const shareCode = `MYN-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
    const slots: Array<{
      slot: "top" | "bottom" | "footwear" | "accessory";
      productId: string | null | undefined;
    }> = [
      { slot: "top", productId: input.items.topId },
      { slot: "bottom", productId: input.items.bottomId },
      { slot: "footwear", productId: input.items.footwearId },
      { slot: "accessory", productId: input.items.accessoryId },
    ];

    const itemPayload = slots
      .filter((s): s is { slot: typeof s.slot; productId: string } =>
        Boolean(s.productId)
      )
      .map((s) => ({
        slot: s.slot,
        productId: s.productId,
      }));

    const { error: rpcErr } = await this.supabase.rpc("create_outfit_tx", {
      p_share_code: shareCode,
      p_title: input.title,
      p_occasion: input.occasion,
      p_is_public: input.isPublic,
      p_items: itemPayload,
    });

    if (rpcErr) {
      throw new Error(`create_outfit_tx failed: ${rpcErr.message}`);
    }

    const created = await this.getByShareCode(shareCode);
    if (!created) {
      throw new Error("Outfit was created but could not be reloaded.");
    }
    return created;
  }
}
