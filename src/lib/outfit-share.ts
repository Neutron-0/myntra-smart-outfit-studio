import type { Occasion, Product } from "./types";

export interface ShareableOutfitDraft {
  top: Product | null;
  bottom: Product | null;
  footwear: Product | null;
  accessory: Product | null;
}

const VALID_OCCASIONS: Occasion[] = ["Casual", "Ethnic", "Party", "Office"];

/**
 * Encodes ONLY non-sensitive product slugs/IDs, occasion, and optional title
 * into query parameters for client-side shareable lookbook URLs.
 */
export function encodeOutfitShareParams(
  draft: ShareableOutfitDraft,
  occasion: Occasion,
  title?: string
): string {
  const params = new URLSearchParams();
  if (draft.top) params.set("top", draft.top.slug);
  if (draft.bottom) params.set("bottom", draft.bottom.slug);
  if (draft.footwear) params.set("footwear", draft.footwear.slug);
  if (draft.accessory) params.set("accessory", draft.accessory.slug);
  params.set("occasion", occasion);
  if (title && title.trim()) {
    params.set("title", title.trim().slice(0, 80));
  }
  return params.toString();
}

export interface DecodedShareResult {
  hasShareParams: boolean;
  draft: ShareableOutfitDraft;
  occasion: Occasion;
  title: string | null;
  missingRefs: string[];
}

export function decodeOutfitShareParams(
  searchParams: Pick<URLSearchParams, "get">,
  catalogue: Product[]
): DecodedShareResult {
  const topRef = searchParams.get("top");
  const bottomRef = searchParams.get("bottom");
  const footwearRef = searchParams.get("footwear");
  const accessoryRef = searchParams.get("accessory");
  const rawOccasion = searchParams.get("occasion");
  const rawTitle = searchParams.get("title");

  const hasShareParams = Boolean(
    topRef || bottomRef || footwearRef || accessoryRef
  );

  const findProduct = (ref: string | null): Product | null => {
    if (!ref) return null;
    const clean = ref.trim();
    return (
      catalogue.find((p) => p.slug === clean || p.id === clean) ?? null
    );
  };

  const missingRefs: string[] = [];
  const resolveSlot = (
    ref: string | null,
    expectedCategory: Product["category"]
  ): Product | null => {
    if (!ref) return null;
    const found = findProduct(ref);
    if (!found || found.category !== expectedCategory) {
      missingRefs.push(ref);
      return null;
    }
    return found;
  };

  const draft: ShareableOutfitDraft = {
    top: resolveSlot(topRef, "Tops"),
    bottom: resolveSlot(bottomRef, "Bottoms"),
    footwear: resolveSlot(footwearRef, "Footwear"),
    accessory: resolveSlot(accessoryRef, "Accessories"),
  };

  const occasion: Occasion = VALID_OCCASIONS.includes(rawOccasion as Occasion)
    ? (rawOccasion as Occasion)
    : "Casual";

  return {
    hasShareParams,
    draft,
    occasion,
    title: rawTitle ? rawTitle.trim().slice(0, 80) : null,
    missingRefs,
  };
}
