"use client";

import React, { useState } from "react";
import { Heart, Layers, ShieldCheck } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { calculateSizeRecommendation } from "@/lib/size-advisor";
import type { Product } from "@/lib/types";

interface ProductCardProps {
  product: Product;
  onSelect: (product: Product) => void;
}

export function ProductCard({ product, onSelect }: ProductCardProps) {
  const {
    fitProfile,
    setOutfitSlot,
    outfitDraft,
    toggleWishlist,
    isWishlisted,
    getLocalFeedbackSkew,
    showToast,
  } = useStore();
  const [imgError, setImgError] = useState(false);

  const discountPct =
    product.mrp > product.price
      ? Math.round(((product.mrp - product.price) / product.mrp) * 100)
      : 0;

  const fitAdvice =
    fitProfile && product.category !== "Accessories"
      ? calculateSizeRecommendation(
          fitProfile,
          product.garmentFit,
          getLocalFeedbackSkew(product.id),
          product.variants
        )
      : null;

  const slotMap: Record<Product["category"], keyof typeof outfitDraft> = {
    Tops: "top",
    Bottoms: "bottom",
    Footwear: "footwear",
    Accessories: "accessory",
  };
  const slotKey = slotMap[product.category];
  const isInOutfit = outfitDraft[slotKey]?.id === product.id;
  const wishlisted = isWishlisted(product.id);

  const handleToggleOutfit = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isInOutfit) {
      setOutfitSlot(slotKey, null);
      showToast(`Removed ${product.name} from Lookbook`);
    } else {
      setOutfitSlot(slotKey, product);
      showToast(`Added ${product.name} to ${product.category} slot`);
    }
  };

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-[#EAEAEC] bg-white transition hover:shadow-[var(--shadow-card-hover)]">
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#F5F5F6]">
        <button
          type="button"
          onClick={() => onSelect(product)}
          aria-label={`View details for ${product.brand} ${product.name}`}
          className="block h-full w-full text-left"
        >
          {product.imageUrl && !imgError ? (
            <img
              src={product.imageUrl}
              alt={`${product.brand} ${product.name}`}
              loading="lazy"
              onError={() => setImgError(true)}
              className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center p-4 text-center text-xs text-[#686B78]">
              <span className="font-bold text-[#282C3F]">{product.brand}</span>
              <span className="mt-1">{product.productType}</span>
            </div>
          )}
        </button>

        {/* Wishlist button */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggleWishlist(product);
          }}
          aria-label={
            wishlisted
              ? `Remove ${product.name} from wishlist`
              : `Save ${product.name} to wishlist`
          }
          aria-pressed={wishlisted}
          className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-white/95 text-[#282C3F] shadow-xs transition hover:scale-105"
        >
          <Heart
            className={`h-4 w-4 ${
              wishlisted ? "fill-[#FF3F6C] text-[#FF3F6C]" : "text-[#535766]"
            }`}
          />
        </button>

        {/* Personalized Size Confidence badge */}
        {fitAdvice && (
          <div className="pointer-events-none absolute bottom-2.5 left-2.5 flex items-center gap-1 rounded-full bg-[#03A685] px-2.5 py-1 text-[10px] font-extrabold tabular-nums text-white shadow-xs">
            <ShieldCheck className="h-3 w-3 shrink-0" />
            <span>
              {fitAdvice.recommendedSize} · {fitAdvice.confidencePct}%
            </span>
          </div>
        )}

        {product.isDemo && (
          <div className="pointer-events-none absolute left-2.5 top-2.5 rounded bg-white/95 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#535766] shadow-xs">
            Demo Fixture
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col justify-between p-3.5">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-xs font-extrabold uppercase tracking-wide text-[#282C3F]">
              {product.brand}
            </span>
            <span className="shrink-0 text-[10px] font-semibold text-[#686B78]">
              {product.garmentFit}
            </span>
          </div>

          <button
            type="button"
            onClick={() => onSelect(product)}
            className="mt-0.5 block w-full truncate text-left text-sm font-medium text-[#535766] hover:text-[#282C3F]"
          >
            {product.name}
          </button>

          <div className="mt-1.5 flex flex-wrap items-baseline gap-1.5 tabular-nums">
            <span className="text-sm font-extrabold text-[#282C3F]">
              ₹{product.price.toLocaleString("en-IN")}
            </span>
            {product.mrp > product.price && (
              <>
                <span className="text-xs text-[#686B78] line-through">
                  ₹{product.mrp.toLocaleString("en-IN")}
                </span>
                <span className="text-xs font-bold text-[#FF905A]">
                  ({discountPct}% OFF)
                </span>
              </>
            )}
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#F5F5F6] pt-2.5">
          <span className="truncate text-[11px] font-semibold text-[#686B78]">
            {product.sizes.length > 0
              ? `Sizes: ${product.sizes.join(", ")}`
              : "Check sizes"}
          </span>
          <button
            type="button"
            onClick={handleToggleOutfit}
            className={`inline-flex shrink-0 items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-bold transition ${
              isInOutfit
                ? "bg-[#282C3F] text-white"
                : "bg-[#FFF0F4] text-[#FF3F6C] hover:bg-[#FFE0E8]"
            }`}
          >
            <Layers className="h-3 w-3" />
            {isInOutfit ? "In Look" : "+ Look"}
          </button>
        </div>
      </div>
    </article>
  );
}
