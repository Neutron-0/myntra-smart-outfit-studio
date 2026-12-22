"use client";

import React from "react";
import { Layers, ShieldCheck, Star } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { calculateSizeRecommendation } from "@/lib/size-advisor";
import type { Product } from "@/lib/types";

interface ProductCardProps {
  product: Product;
  onSelect: (product: Product) => void;
}

export function ProductCard({ product, onSelect }: ProductCardProps) {
  const { fitProfile, setOutfitSlot, outfitDraft, showToast } = useStore();

  const discountPct = Math.round(
    ((product.mrp - product.price) / product.mrp) * 100
  );

  const fitAdvice = fitProfile
    ? calculateSizeRecommendation(fitProfile, product.garmentFit)
    : null;

  const slotMap: Record<Product["category"], keyof typeof outfitDraft> = {
    Tops: "top",
    Bottoms: "bottom",
    Footwear: "footwear",
    Accessories: "accessory",
  };
  const slotKey = slotMap[product.category];
  const isInOutfit = outfitDraft[slotKey]?.id === product.id;

  const handleToggleOutfit = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isInOutfit) {
      setOutfitSlot(slotKey, null);
      showToast(`Removed ${product.brand} from Outfit Builder`);
    } else {
      setOutfitSlot(slotKey, product);
      showToast(`Added ${product.brand} to ${product.category} slot`);
    }
  };

  return (
    <article
      onClick={() => onSelect(product)}
      className="group cursor-pointer overflow-hidden rounded-xl border border-[#EAEAEC] bg-white transition hover:-translate-y-0.5 hover:shadow-lg"
    >
      <div className="relative aspect-[9/8] w-full overflow-hidden bg-[#F5F5F6]">
        <img
          src={product.imageUrl}
          alt={product.name}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-103"
        />

        {/* Rating pill */}
        <div className="absolute bottom-2.5 left-2.5 flex items-center gap-1 rounded bg-white/95 px-2 py-0.5 text-[11px] font-bold text-[#282C3F] shadow-xs">
          <span>{product.rating}</span>
          <Star className="h-3 w-3 fill-[#03A685] text-[#03A685]" />
          <span className="text-[#7E818C]">| {product.ratingCount}</span>
        </div>

        {/* Personalized Size Confidence badge */}
        {fitAdvice && product.category !== "Accessories" && (
          <div className="absolute top-2.5 right-2.5 flex items-center gap-1 rounded-full bg-[#03A685] px-2.5 py-1 text-[10px] font-extrabold text-white shadow-sm">
            <ShieldCheck className="h-3 w-3" />
            <span>
              {fitAdvice.recommendedSize} · {fitAdvice.confidencePct}% Fit
            </span>
          </div>
        )}
      </div>

      <div className="p-3.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-extrabold uppercase tracking-wide text-[#282C3F]">
            {product.brand}
          </span>
          <span className="rounded bg-[#F5F5F6] px-1.5 py-0.5 text-[10px] font-bold text-[#535766]">
            {product.garmentFit} Fit
          </span>
        </div>

        <h3 className="mt-0.5 truncate text-sm font-medium text-[#535766]">
          {product.name}
        </h3>

        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-sm font-extrabold text-[#282C3F]">
            ₹{product.price.toLocaleString("en-IN")}
          </span>
          <span className="text-xs text-[#94969F] line-through">
            ₹{product.mrp.toLocaleString("en-IN")}
          </span>
          <span className="text-xs font-bold text-[#FF905A]">
            ({discountPct}% OFF)
          </span>
        </div>

        <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#F5F5F6] pt-2.5">
          <span className="text-[11px] font-semibold text-[#7E818C]">
            Sizes: {product.sizes.join(", ")}
          </span>
          <button
            type="button"
            onClick={handleToggleOutfit}
            className={`flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-bold transition ${
              isInOutfit
                ? "bg-[#282C3F] text-white"
                : "bg-[#FFF0F4] text-[#FF3F6C] hover:bg-[#FFE0E8]"
            }`}
          >
            <Layers className="h-3 w-3" />
            {isInOutfit ? "In Look" : "+ Outfit"}
          </button>
        </div>
      </div>
    </article>
  );
}
