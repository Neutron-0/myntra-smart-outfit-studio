"use client";

import React, { useState } from "react";
import { motion } from "motion/react";
import { Heart, Layers, ShieldCheck } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { MOTION_TRANSITIONS } from "@/lib/motion/presets";
import { calculateSizeRecommendation } from "@/lib/size-advisor";
import type { Product } from "@/lib/types";

interface ProductCardProps {
  product: Product;
  onSelect: (product: Product) => void;
  priority?: boolean;
}

export function ProductCard({
  product,
  onSelect,
  priority = false,
}: ProductCardProps) {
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
    <motion.article
      layout="position"
      whileHover={{ y: -2 }}
      transition={MOTION_TRANSITIONS.standard}
      className="group flex h-full flex-col bg-white transition-shadow duration-300 ease-out hover:shadow-[0_4px_20px_rgba(40,44,63,0.08)]"
    >
      {/* Clean Unobstructed 3:4 Fashion Photography */}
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
              loading={priority ? "eager" : "lazy"}
              fetchPriority={priority ? "high" : "auto"}
              decoding="async"
              onError={() => setImgError(true)}
              className="h-full w-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.04]"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center p-4 text-center text-xs text-[#686B78]">
              <span className="font-bold text-[#282C3F]">{product.brand}</span>
              <span className="mt-1">{product.productType}</span>
            </div>
          )}
        </button>

        {/* Wishlist Heart */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.85 }}
          transition={MOTION_TRANSITIONS.snappySpring}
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
          className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-[#282C3F] shadow-xs backdrop-blur-xs transition hover:bg-white"
        >
          <Heart
            className={`h-4 w-4 transition-colors ${
              wishlisted ? "fill-[#FF3F6C] text-[#FF3F6C]" : "text-[#535766]"
            }`}
          />
        </motion.button>

        {/* Fit Confidence Badge (Myntra-style clean white pill, only when Fit Profile is active) */}
        {fitAdvice && (
          <div className="pointer-events-none absolute bottom-2.5 left-2.5 flex items-center gap-1 rounded-xs bg-white/95 px-2 py-0.5 text-[10px] font-bold tabular-nums text-[#282C3F] shadow-xs backdrop-blur-xs">
            <ShieldCheck className="h-3 w-3 shrink-0 text-[#14958F]" />
            <span>
              {fitAdvice.recommendedSize} · {fitAdvice.confidencePct}% Fit
            </span>
          </div>
        )}

        {/* Desktop Hover Quick-Look Overlay */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 hidden translate-y-2 bg-white/95 px-3 py-2 opacity-0 backdrop-blur-xs transition-all duration-200 group-hover:pointer-events-auto group-hover:translate-y-0 group-hover:opacity-100 md:block">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-[11px] font-semibold text-[#535766]">
              Sizes: {product.sizes.join(" · ")}
            </span>
            <button
              type="button"
              onClick={handleToggleOutfit}
              className={`inline-flex shrink-0 items-center gap-1 rounded-sm px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider transition ${
                isInOutfit
                  ? "bg-[#282C3F] text-white"
                  : "border border-[#FF3F6C] text-[#FF3F6C] hover:bg-[#FF3F6C] hover:text-white"
              }`}
            >
              <Layers className="h-3 w-3" />
              {isInOutfit ? "In Look" : "+ Look"}
            </button>
          </div>
        </div>
      </div>

      {/* Crisp Myntra Product Metadata */}
      <div className="flex flex-1 flex-col justify-between px-2.5 py-3">
        <div>
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="truncate text-[13px] font-bold text-[#282C3F]">
              {product.brand}
            </h3>
            <span className="shrink-0 text-[10px] font-medium text-[#686B78]">
              {product.garmentFit}
            </span>
          </div>

          <button
            type="button"
            onClick={() => onSelect(product)}
            className="mt-0.5 block w-full truncate text-left text-xs font-normal text-[#535766] hover:text-[#282C3F]"
          >
            {product.name}
          </button>

          <div className="mt-1.5 flex flex-wrap items-baseline gap-1.5 tabular-nums">
            <span className="text-[14px] font-bold text-[#282C3F]">
              Rs. {product.price.toLocaleString("en-IN")}
            </span>
            {product.mrp > product.price && (
              <>
                <span className="text-[12px] text-[#7E818C] line-through">
                  Rs. {product.mrp.toLocaleString("en-IN")}
                </span>
                <span className="text-[12px] font-bold text-[#FF905A]">
                  ({discountPct}% OFF)
                </span>
              </>
            )}
          </div>
        </div>

        {/* Mobile-always-accessible Lookbook toggle */}
        <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-[#F5F5F6] pt-2 md:hidden">
          <span className="truncate text-[10px] font-medium text-[#686B78]">
            {product.sizes.join(", ")}
          </span>
          <button
            type="button"
            onClick={handleToggleOutfit}
            className={`inline-flex shrink-0 items-center gap-1 rounded-sm px-2 py-1 text-[10px] font-extrabold uppercase tracking-wide ${
              isInOutfit
                ? "bg-[#282C3F] text-white"
                : "border border-[#FF3F6C] text-[#FF3F6C]"
            }`}
          >
            <Layers className="h-3 w-3" />
            {isInOutfit ? "In Look" : "+ Look"}
          </button>
        </div>
      </div>
    </motion.article>
  );
}
