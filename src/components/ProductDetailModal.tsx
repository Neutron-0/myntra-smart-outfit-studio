"use client";

import React, { useEffect, useId, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ExternalLink,
  Heart,
  Layers,
  Ruler,
  ShieldCheck,
  ShoppingBag,
  X,
} from "lucide-react";
import { NativeDialog } from "./NativeDialog";
import { useStore } from "@/context/StoreContext";
import { calculateSizeRecommendation } from "@/lib/size-advisor";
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
  const router = useRouter();
  const {
    fitProfile,
    setFitProfile,
    addToCart,
    setOutfitSlot,
    toggleWishlist,
    isWishlisted,
    getLocalFeedbackSkew,
    showToast,
  } = useStore();

  const titleId = useId();
  const heightId = useId();
  const weightId = useId();
  const fitId = useId();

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
    const h = fitProfile?.heightCm ?? heightCm;
    const w = fitProfile?.weightKg ?? weightKg;
    const f = fitProfile?.preferredFit ?? preferredFit;
    queueMicrotask(() => {
      if (!active) return;
      setHeightCm(h);
      setWeightKg(w);
      setPreferredFit(f);
    });

    const firstAvailable =
      product.variants.find((v) => v.availabilityStatus !== "out_of_stock")
        ?.sizeCode ?? product.sizes[0] ?? "M";

    if (product.isDemo) {
      queueMicrotask(() => {
        if (!active) return;
        const localAdvice = calculateSizeRecommendation(
          {
            heightCm: fitProfile?.heightCm ?? heightCm,
            weightKg: fitProfile?.weightKg ?? weightKg,
            preferredFit: fitProfile?.preferredFit ?? preferredFit,
          },
          product.garmentFit,
          getLocalFeedbackSkew(product.id),
          product.variants
        );
        setAdvice(localAdvice);
        setSelectedSize(
          product.sizes.includes(localAdvice.recommendedSize)
            ? localAdvice.recommendedSize
            : firstAvailable
        );
      });
      return () => {
        active = false;
      };
    }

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
          setSelectedSize(firstAvailable);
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

  const recalculate = async () => {
    if (!product) return;
    setLoadingAdvice(true);
    try {
      if (product.isDemo) {
        const local = calculateSizeRecommendation(
          { heightCm, weightKg, preferredFit },
          product.garmentFit,
          getLocalFeedbackSkew(product.id),
          product.variants
        );
        setAdvice(local);
        setFitProfile({
          heightCm,
          weightKg,
          preferredFit,
          recommendedSize: local.recommendedSize,
        });
        if (product.sizes.includes(local.recommendedSize)) {
          setSelectedSize(local.recommendedSize);
        }
        return;
      }

      const res = await fetch("/api/size-advisor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          heightCm,
          weightKg,
          preferredFit,
          productId: product.id,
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
    if (!product) return;
    const slotMap = {
      Tops: "top",
      Bottoms: "bottom",
      Footwear: "footwear",
      Accessories: "accessory",
    } as const;
    setOutfitSlot(slotMap[product.category], product);
    showToast(`Added ${product.name} to Lookbook`);
  };

  const handleBuildOutfitFromHere = () => {
    handleAddToOutfit();
    onClose();
    router.push("/lookbook");
  };

  const hasMeasurements = Boolean(
    product?.variants.some((v) => v.chestCm || v.waistCm || v.lengthCm)
  );

  return (
    <NativeDialog
      open={Boolean(product)}
      onClose={onClose}
      ariaLabelledBy={titleId}
      className="w-full max-w-3xl rounded-2xl bg-white shadow-2xl"
    >
      {product && (
        <div className="relative grid max-h-[90dvh] grid-cols-1 overflow-y-auto md:grid-cols-12">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close product details"
            className="absolute right-4 top-4 z-10 rounded-full bg-white/95 p-2 text-[#282C3F] shadow hover:bg-[#F5F5F6]"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="bg-[#F5F5F6] p-5 md:col-span-5 space-y-4">
            <img
              src={product.imageUrl}
              alt={product.name}
              className="aspect-[3/4] w-full rounded-xl object-cover shadow-xs"
            />
            <div className="space-y-1.5 text-xs text-[#535766]">
              <p>
                <strong>Fabric:</strong> {product.fabric}
              </p>
              <p>
                <strong>Occasion:</strong> {product.occasion}
              </p>
              <p>
                <strong>Garment Cut:</strong> {product.garmentFit} Fit
              </p>
              <p>
                <strong>Colour:</strong> {product.color}
              </p>
              {product.department && (
                <p>
                  <strong>Department:</strong> {product.department}
                </p>
              )}
              <p>
                <strong>Source:</strong>{" "}
                {product.isDemo
                  ? "Demo Fixture — Editorial Unsplash Photography"
                  : product.sourceProvider ?? "Verified Feed"}
              </p>
              {product.isDemo && (
                <p>
                  <strong>Snapshot:</strong> 2026-12-22 (not live Myntra SKU stock)
                </p>
              )}
              {!product.isDemo && product.sourceUrl && (
                <a
                  href={product.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex items-center gap-1 font-bold text-[#FF3F6C] hover:underline"
                >
                  View on Myntra <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          </div>

          <div className="p-5 sm:p-6 md:col-span-7 space-y-4">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#FF3F6C]">
                {product.brand}
              </p>
              <h1
                id={titleId}
                className="mt-0.5 text-xl font-extrabold text-[#282C3F]"
              >
                {product.name}
              </h1>
              <p className="mt-1.5 text-xs text-[#535766] leading-relaxed">
                {product.description}
              </p>
            </div>

            <div className="flex items-baseline gap-2.5 border-b border-[#EAEAEC] pb-3 tabular-nums">
              <span className="text-2xl font-extrabold text-[#282C3F]">
                ₹{product.price.toLocaleString("en-IN")}
              </span>
              {product.mrp > product.price && (
                <span className="text-sm text-[#686B78] line-through">
                  ₹{product.mrp.toLocaleString("en-IN")}
                </span>
              )}
            </div>

            {/* Integrated Size Advisor */}
            {!product.sizes.includes("Free Size") && (
              <div className="rounded-xl border border-[#03A685]/30 bg-[#F4FBF9] p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-xs font-extrabold text-[#282C3F]">
                    <Ruler className="h-4 w-4 text-[#03A685]" />
                    Size &amp; Fit Confidence
                  </span>
                  {advice && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#03A685] px-2.5 py-0.5 text-[11px] font-extrabold tabular-nums text-white">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      {advice.recommendedSize} · {advice.confidencePct}% (
                      {advice.evidenceLevel} evidence)
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label
                      htmlFor={heightId}
                      className="block text-[10px] font-bold uppercase text-[#535766]"
                    >
                      Height (cm)
                    </label>
                    <input
                      id={heightId}
                      type="number"
                      value={heightCm}
                      onChange={(e) => setHeightCm(Number(e.target.value))}
                      className="mt-1 w-full rounded border border-[#D4D5D9] bg-white px-2 py-1.5 text-xs font-semibold tabular-nums"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor={weightId}
                      className="block text-[10px] font-bold uppercase text-[#535766]"
                    >
                      Weight (kg)
                    </label>
                    <input
                      id={weightId}
                      type="number"
                      value={weightKg}
                      onChange={(e) => setWeightKg(Number(e.target.value))}
                      className="mt-1 w-full rounded border border-[#D4D5D9] bg-white px-2 py-1.5 text-xs font-semibold tabular-nums"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor={fitId}
                      className="block text-[10px] font-bold uppercase text-[#535766]"
                    >
                      Fit
                    </label>
                    <select
                      id={fitId}
                      value={preferredFit}
                      onChange={(e) =>
                        setPreferredFit(e.target.value as PreferredFit)
                      }
                      className="mt-1 w-full rounded border border-[#D4D5D9] bg-white px-2 py-1.5 text-xs font-semibold"
                    >
                      <option value="Slim">Slim</option>
                      <option value="Regular">Regular</option>
                      <option value="Relaxed">Relaxed</option>
                    </select>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={recalculate}
                  disabled={loadingAdvice}
                  className="text-[11px] font-extrabold text-[#FF3F6C] hover:underline"
                >
                  {loadingAdvice ? "Calculating..." : "Recalculate Fit →"}
                </button>

                {advice?.rationale && (
                  <p className="text-[11px] text-[#535766]">{advice.rationale}</p>
                )}

                {advice?.limitationNote && (
                  <p className="text-[11px] text-[#686B78]">
                    {advice.limitationNote}
                  </p>
                )}

                {advice?.feedbackAlert && (
                  <div className="flex items-start gap-2 rounded-lg bg-[#FFF4E5] p-2 text-[11px] font-semibold text-[#9A3412]">
                    <AlertTriangle className="h-4 w-4 shrink-0 text-[#EA580C]" />
                    <span>{advice.feedbackAlert}</span>
                  </div>
                )}
              </div>
            )}

            {/* Size Variants Selector */}
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wide text-[#535766]">
                Select Size
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {product.variants.map((v) => {
                  const isOos = v.availabilityStatus === "out_of_stock";
                  const breakdown = advice?.sizeBreakdown.find(
                    (b) => b.size === v.sizeCode
                  );
                  const isRec = advice?.recommendedSize === v.sizeCode;

                  return (
                    <button
                      key={v.id}
                      type="button"
                      disabled={isOos}
                      onClick={() => setSelectedSize(v.sizeCode)}
                      className={`relative rounded-lg border px-3.5 py-2 text-xs font-extrabold transition ${
                        isOos
                          ? "cursor-not-allowed border-[#EAEAEC] bg-[#F5F5F6] text-[#94969F] line-through"
                          : selectedSize === v.sizeCode
                          ? "border-[#FF3F6C] bg-[#FFF0F4] text-[#FF3F6C]"
                          : "border-[#D4D5D9] text-[#282C3F] hover:border-[#282C3F]"
                      }`}
                    >
                      <span>{v.sizeCode}</span>
                      {breakdown && !isOos && (
                        <span className="ml-1 text-[10px] font-semibold tabular-nums text-[#686B78]">
                          ({breakdown.confidencePct}%)
                        </span>
                      )}
                      {isRec && !isOos && (
                        <span className="absolute -top-2 right-1 rounded bg-[#03A685] px-1 text-[9px] font-extrabold text-white">
                          BEST
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Garment Size Chart (when measurements exist) */}
            {hasMeasurements && (
              <div className="rounded-xl border border-[#EAEAEC] p-3">
                <p className="text-[11px] font-extrabold uppercase tracking-wide text-[#535766]">
                  Garment Size Chart (cm)
                </p>
                <div className="mt-2 overflow-x-auto">
                  <table className="w-full text-left text-[11px] tabular-nums">
                    <thead>
                      <tr className="border-b border-[#EAEAEC] text-[#686B78]">
                        <th className="py-1 pr-3">Size</th>
                        <th className="py-1 pr-3">Chest</th>
                        <th className="py-1 pr-3">Waist</th>
                        <th className="py-1">Length</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F5F5F6]">
                      {product.variants.map((v) => (
                        <tr key={v.id}>
                          <td className="py-1 pr-3 font-bold">{v.sizeCode}</td>
                          <td className="py-1 pr-3">{v.chestCm ?? "—"}</td>
                          <td className="py-1 pr-3">{v.waistCm ?? "—"}</td>
                          <td className="py-1">{v.lengthCm ?? "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  addToCart(product, selectedSize, {
                    recommendedSize: advice?.recommendedSize,
                    fitConfidence: advice?.confidencePct,
                  });
                  onClose();
                }}
                className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#FF3F6C] px-4 py-3 text-xs font-extrabold uppercase tracking-wider text-white hover:bg-[#E62E5A]"
              >
                <ShoppingBag className="h-4 w-4" />
                Add to Bag
              </button>

              <button
                type="button"
                onClick={() => toggleWishlist(product)}
                aria-label="Toggle wishlist"
                aria-pressed={isWishlisted(product.id)}
                className="inline-flex items-center justify-center rounded-lg border border-[#D4D5D9] px-3.5 py-3 text-[#282C3F] hover:bg-[#F5F5F6]"
              >
                <Heart
                  className={`h-4 w-4 ${
                    isWishlisted(product.id)
                      ? "fill-[#FF3F6C] text-[#FF3F6C]"
                      : ""
                  }`}
                />
              </button>

              <button
                type="button"
                onClick={handleBuildOutfitFromHere}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#282C3F] px-4 py-3 text-xs font-extrabold uppercase tracking-wider text-[#282C3F] hover:bg-[#F5F5F6]"
              >
                <Layers className="h-4 w-4" />
                Build Outfit
              </button>
            </div>
          </div>
        </div>
      )}
    </NativeDialog>
  );
}
