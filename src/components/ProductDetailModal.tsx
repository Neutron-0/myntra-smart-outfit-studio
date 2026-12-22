"use client";

import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  Layers,
  Ruler,
  ShieldCheck,
  ShoppingBag,
  X,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import type {
  PreferredFit,
  Product,
  SizeAdviceResult,
  SizeCode,
} from "@/lib/types";

interface ProductDetailModalProps {
  product: Product | null;
  onClose: () => void;
}

export function ProductDetailModal({
  product,
  onClose,
}: ProductDetailModalProps) {
  const {
    fitProfile,
    setFitProfile,
    addToCart,
    setOutfitSlot,
    showToast,
  } = useStore();

  const [selectedSize, setSelectedSize] = useState<SizeCode>("M");
  const [heightCm, setHeightCm] = useState<number>(fitProfile?.heightCm ?? 174);
  const [weightKg, setWeightKg] = useState<number>(fitProfile?.weightKg ?? 70);
  const [preferredFit, setPreferredFit] = useState<PreferredFit>(
    fitProfile?.preferredFit ?? "Regular"
  );
  const [advice, setAdvice] = useState<SizeAdviceResult | null>(null);
  const [loadingAdvice, setLoadingAdvice] = useState(false);

  useEffect(() => {
    if (!product) return;
    let active = true;
    const defaultSize = product.sizes.includes("Free Size")
      ? "Free Size"
      : fitProfile?.recommendedSize &&
        product.sizes.includes(fitProfile.recommendedSize)
      ? fitProfile.recommendedSize
      : product.sizes[0];

    fetch("/api/size-advisor", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        heightCm: fitProfile?.heightCm ?? heightCm,
        weightKg: fitProfile?.weightKg ?? weightKg,
        preferredFit: fitProfile?.preferredFit ?? preferredFit,
        productId: product.id,
      }),
    })
      .then((res) => res.json())
      .then((data: SizeAdviceResult) => {
        if (!active) return;
        setAdvice(data);
        if (
          !product.sizes.includes("Free Size") &&
          product.sizes.includes(data.recommendedSize)
        ) {
          setSelectedSize(data.recommendedSize);
        } else {
          setSelectedSize(defaultSize);
        }
      })
      .finally(() => {
        if (active) setLoadingAdvice(false);
      });

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product?.id]);

  if (!product) return null;

  const recalculate = async () => {
    setLoadingAdvice(true);
    try {
      const res = await fetch("/api/size-advisor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          heightCm,
          weightKg,
          preferredFit,
          productId: product.id,
          sessionId: "default-shopper",
        }),
      });
      const data = (await res.json()) as SizeAdviceResult;
      setAdvice(data);
      setFitProfile({
        heightCm,
        weightKg,
        preferredFit,
        recommendedSize: data.recommendedSize,
      });
      if (product.sizes.includes(data.recommendedSize)) {
        setSelectedSize(data.recommendedSize);
      }
    } finally {
      setLoadingAdvice(false);
    }
  };

  const handleAddToOutfit = () => {
    const slotMap = {
      Tops: "top",
      Bottoms: "bottom",
      Footwear: "footwear",
      Accessories: "accessory",
    } as const;
    setOutfitSlot(slotMap[product.category], product);
    showToast(`Added ${product.name} to Outfit Builder`);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
      <div className="relative grid max-h-[92vh] w-full max-w-3xl grid-cols-1 overflow-y-auto rounded-2xl bg-white shadow-2xl md:grid-cols-12">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close product details"
          className="absolute right-4 top-4 z-10 rounded-full bg-white/90 p-2 text-[#282C3F] shadow hover:bg-[#F5F5F6]"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="bg-[#F5F5F6] p-6 md:col-span-5 flex flex-col justify-between">
          <img
            src={product.imageUrl}
            alt={product.name}
            className="w-full rounded-xl object-cover shadow-xs"
          />
          <div className="mt-4 space-y-1.5 text-xs text-[#535766]">
            <p>
              <strong>Fabric:</strong> {product.fabric}
            </p>
            <p>
              <strong>Occasion:</strong> {product.occasion}
            </p>
            <p>
              <strong>Garment Cut:</strong> {product.garmentFit} Fit
            </p>
          </div>
        </div>

        <div className="p-6 md:col-span-7 space-y-4">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#FF3F6C]">
              {product.brand}
            </p>
            <h2 className="mt-0.5 text-xl font-extrabold text-[#282C3F]">
              {product.name}
            </h2>
            <p className="mt-1.5 text-xs text-[#535766]">{product.description}</p>
          </div>

          <div className="flex items-baseline gap-2.5 border-b border-[#EAEAEC] pb-3">
            <span className="text-2xl font-extrabold text-[#282C3F]">
              ₹{product.price.toLocaleString("en-IN")}
            </span>
            <span className="text-sm text-[#94969F] line-through">
              ₹{product.mrp.toLocaleString("en-IN")}
            </span>
          </div>

          {/* Interactive Size Advisor */}
          {!product.sizes.includes("Free Size") && (
            <div className="rounded-xl border border-[#03A685]/30 bg-[#F4FBF9] p-3.5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-extrabold text-[#282C3F]">
                  <Ruler className="h-4 w-4 text-[#03A685]" />
                  Size &amp; Fit Confidence Advisor
                </span>
                {advice && (
                  <span className="flex items-center gap-1 rounded-full bg-[#03A685] px-2.5 py-0.5 text-[11px] font-extrabold text-white">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    {advice.recommendedSize} · {advice.confidencePct}%
                  </span>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2">
                <input
                  type="number"
                  value={heightCm}
                  onChange={(e) => setHeightCm(Number(e.target.value))}
                  aria-label="Height cm"
                  placeholder="cm"
                  className="rounded border border-[#D4D5D9] bg-white px-2 py-1.5 text-xs font-semibold"
                />
                <input
                  type="number"
                  value={weightKg}
                  onChange={(e) => setWeightKg(Number(e.target.value))}
                  aria-label="Weight kg"
                  placeholder="kg"
                  className="rounded border border-[#D4D5D9] bg-white px-2 py-1.5 text-xs font-semibold"
                />
                <select
                  value={preferredFit}
                  onChange={(e) =>
                    setPreferredFit(e.target.value as PreferredFit)
                  }
                  aria-label="Preferred fit"
                  className="rounded border border-[#D4D5D9] bg-white px-2 py-1.5 text-xs font-semibold"
                >
                  <option value="Slim">Slim</option>
                  <option value="Regular">Regular</option>
                  <option value="Relaxed">Relaxed</option>
                </select>
              </div>

              <button
                type="button"
                onClick={recalculate}
                disabled={loadingAdvice}
                className="text-[11px] font-extrabold text-[#FF3F6C] hover:underline"
              >
                {loadingAdvice ? "Updating..." : "Update Fit Confidence →"}
              </button>

              {advice?.feedbackAlert && (
                <div className="flex items-start gap-2 rounded-lg bg-[#FFF4E5] p-2 text-[11px] font-semibold text-[#9A3412]">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-[#EA580C]" />
                  <span>{advice.feedbackAlert}</span>
                </div>
              )}
            </div>
          )}

          {/* Size Selector */}
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wide text-[#535766]">
              Select Size
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {product.sizes.map((sz) => {
                const breakdown = advice?.sizeBreakdown.find(
                  (b) => b.size === sz
                );
                const isRec = advice?.recommendedSize === sz;
                return (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setSelectedSize(sz)}
                    className={`relative rounded-lg border px-4 py-2 text-xs font-extrabold transition ${
                      selectedSize === sz
                        ? "border-[#FF3F6C] bg-[#FFF0F4] text-[#FF3F6C]"
                        : "border-[#D4D5D9] text-[#282C3F] hover:border-[#282C3F]"
                    }`}
                  >
                    <span>{sz}</span>
                    {breakdown && (
                      <span className="ml-1.5 text-[10px] font-semibold text-[#7E818C]">
                        ({breakdown.confidencePct}%)
                      </span>
                    )}
                    {isRec && (
                      <span className="absolute -top-2 right-1 rounded bg-[#03A685] px-1 text-[9px] font-extrabold text-white">
                        BEST
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                addToCart(product, selectedSize, {
                  recommendedSize: advice?.recommendedSize,
                  fitConfidence: advice?.confidencePct,
                });
                onClose();
              }}
              className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#FF3F6C] py-3 text-xs font-extrabold uppercase tracking-wider text-white hover:bg-[#E62E5A]"
            >
              <ShoppingBag className="h-4 w-4" />
              Add to Bag
            </button>

            <button
              type="button"
              onClick={handleAddToOutfit}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-[#282C3F] px-4 py-3 text-xs font-extrabold uppercase tracking-wider text-[#282C3F] hover:bg-[#F5F5F6]"
            >
              <Layers className="h-4 w-4" />
              Add to Look
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
