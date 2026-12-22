import type { Occasion, OutfitRecord } from "@/lib/types";

export interface CreateOutfitInput {
  title: string;
  occasion: Occasion;
  isPublic: boolean;
  items: {
    topId?: string | null;
    bottomId?: string | null;
    footwearId?: string | null;
    accessoryId?: string | null;
  };
}

export interface OutfitRepository {
  readonly sourceName: "demo" | "supabase";
  listOutfits(): Promise<OutfitRecord[]>;
  getByShareCode(shareCode: string): Promise<OutfitRecord | null>;
  saveOutfit(ownerId: string, input: CreateOutfitInput): Promise<OutfitRecord>;
}
