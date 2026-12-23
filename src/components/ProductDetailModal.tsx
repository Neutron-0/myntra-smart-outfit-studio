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
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useStore } from "@/context/StoreContext";
import { getMyntraRedirectTarget } from "@/lib/myntra-redirect";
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
    getProductWithLiveStock,
    showToast,
  } = useStore();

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

    const liveAtOpen = getProductWithLiveStock(product);
    const firstAvailable =
      liveAtOpen.variants.find(
        (v) => v.availabilityStatus !== "out_of_stock" && v.stockQty !== 0
      )?.sizeCode ??
      liveAtOpen.sizes[0] ??
      "M";

    if (liveAtOpen.isDemo) {
      queueMicrotask(() => {
        if (!active) return;
        const localAdvice = calculateSizeRecommendation(
          {
            heightCm: fitProfile?.heightCm ?? heightCm,
            weightKg: fitProfile?.weightKg ?? weightKg,
            preferredFit: fitProfile?.preferredFit ?? preferredFit,
          },
          liveAtOpen.garmentFit,
          getLocalFeedbackSkew(liveAtOpen.id),
          liveAtOpen.variants
        );
        setAdvice(localAdvice);
        setSelectedSize(
          liveAtOpen.sizes.includes(localAdvice.recommendedSize)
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
        productId: liveAtOpen.id,
      }),
    })
      .then(async (res) => {
        if (!res.ok) return null;
        const raw = await res.json();
        return (raw?.success ? raw.data : raw) as SizeAdviceResult;
      })
      .then((data) => {
        if (!active || !data || !Array.isArray(data.sizeBreakdown)) return;
        setAdvice(data);
        if (
          !liveAtOpen.sizes.includes("Free Size") &&
          liveAtOpen.sizes.includes(data.recommendedSize)
        ) {
          setSelectedSize(data.recommendedSize);
        } else {
          setSelectedSize(firstAvailable);
        }
      })
      .catch(() => {
        // Fallback silently; user can still select sizes manually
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
    const current = getProductWithLiveStock(product);
    setLoadingAdvice(true);
    try {
      if (current.isDemo) {
        const local = calculateSizeRecommendation(
          { heightCm, weightKg, preferredFit },
          current.garmentFit,
          getLocalFeedbackSkew(current.id),
          current.variants
        );
        setAdvice(local);
        setFitProfile({
          heightCm,
          weightKg,
          preferredFit,
          recommendedSize: local.recommendedSize,
        });
        if (current.sizes.includes(local.recommendedSize)) {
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
          productId: current.id,
        }),
      });
      if (!res.ok) return;
      const raw = await res.json();
      const data = (raw?.success ? raw.data : raw) as SizeAdviceResult;
      if (!Array.isArray(data?.sizeBreakdown)) return;
      setAdvice(data);
      setFitProfile({
        heightCm,
        weightKg,
        preferredFit,
        recommendedSize: data.recommendedSize,
      });
      if (current.sizes.includes(data.recommendedSize)) {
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

  const discountPct =
    product && product.mrp > product.price
      ? Math.round(((product.mrp - product.price) / product.mrp) * 100)
      : 0;

  const liveProduct = product ? getProductWithLiveStock(product) : null;
  const myntraTarget = liveProduct ? getMyntraRedirectTarget(liveProduct) : null;
  const selectedVariant = liveProduct?.variants.find(
    (v) => v.sizeCode === selectedSize
  );
  const selectedOutOfStock =
    selectedVariant?.availabilityStatus === "out_of_stock" ||
    selectedVariant?.stockQty === 0;

  return (
    <Dialog
      open={Boolean(product)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="max-h-[90dvh] w-full max-w-3xl sm:max-w-3xl overflow-y-auto rounded-2xl bg-white p-0 shadow-2xl">
        {liveProduct && (
          <div className="grid grid-cols-1 md:grid-cols-12">
            {/* Left Image & Provenance Column */}
            <div className="bg-[#F5F5F6] p-5 md:col-span-5 space-y-4">
              <div className="relative overflow-hidden rounded-xl bg-white shadow-xs">
                <img
                  src={liveProduct.imageUrl}
                  alt={liveProduct.name}
                  className="aspect-[3/4] w-full object-cover"
                />
                {liveProduct.isDemo && (
                  <Badge
                    variant="secondary"
                    className="absolute left-2.5 top-2.5 bg-white/95 text-[10px] font-bold uppercase text-[#535766]"
                  >
                    Demo Fixture
                  </Badge>
                )}
              </div>

              <div className="space-y-1.5 rounded-xl border border-[#EAEAEC] bg-white p-3.5 text-xs text-[#535766]">
                <p>
                  <strong>Fabric:</strong> {liveProduct.fabric}
                </p>
                <p>
                  <strong>Occasion:</strong> {liveProduct.occasion}
                </p>
                <p>
                  <strong>Garment Cut:</strong> {liveProduct.garmentFit} Fit
                </p>
                <p>
                  <strong>Colour:</strong> {liveProduct.color}
                </p>
                {liveProduct.department && (
                  <p>
                    <strong>Department:</strong> {liveProduct.department}
                  </p>
                )}
                <p>
                  <strong>Source:</strong>{" "}
                  {liveProduct.isDemo
                    ? "Demo Fixture — Editorial Unsplash Photography"
                    : liveProduct.sourceProvider ?? "Verified Feed"}
                </p>
                {liveProduct.isDemo && (
                  <p>
                    <strong>Snapshot:</strong> 2026-12-22 (local live inventory)
                  </p>
                )}
                {!liveProduct.isDemo && liveProduct.sourceUrl && (
                  <a
                    href={liveProduct.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex items-center gap-1 font-bold text-[#FF3F6C] hover:underline"
                  >
                    View on Myntra <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </div>

            {/* Right Info, Fit Advisor & Actions Column */}
            <div className="p-5 sm:p-6 md:col-span-7 space-y-4">
              <DialogHeader className="text-left space-y-1">
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#FF3F6C]">
                  {liveProduct.brand}
                </p>
                <DialogTitle className="text-xl font-extrabold text-[#282C3F]">
                  {liveProduct.name}
                </DialogTitle>
                <DialogDescription className="text-xs text-[#535766] leading-relaxed">
                  {liveProduct.description}
                </DialogDescription>
              </DialogHeader>

              <div className="flex flex-wrap items-baseline gap-2.5 border-b border-[#EAEAEC] pb-3 tabular-nums">
                <span className="text-2xl font-extrabold text-[#282C3F]">
                  ₹{liveProduct.price.toLocaleString("en-IN")}
                </span>
                {liveProduct.mrp > liveProduct.price && (
                  <>
                    <span className="text-sm text-[#686B78] line-through">
                      ₹{liveProduct.mrp.toLocaleString("en-IN")}
                    </span>
                    <Badge className="bg-[#FFF0F4] text-[#FF3F6C] font-bold">
                      {discountPct}% OFF
                    </Badge>
                  </>
                )}
              </div>

              <Tabs defaultValue="fit" className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="fit">Size &amp; Fit Advisor</TabsTrigger>
                  <TabsTrigger value="chart" disabled={!hasMeasurements}>
                    Garment Size Chart
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="fit" className="mt-3 space-y-4">
                  {!liveProduct.sizes.includes("Free Size") && (
                    <div className="rounded-sm border border-[#EAEAEC] bg-[#FAFAFB] p-3.5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="flex items-center gap-1.5 text-xs font-extrabold text-[#282C3F]">
                          <Ruler className="h-4 w-4 text-[#FF3F6C]" />
                          Size &amp; Fit Confidence
                        </span>
                        {advice && (
                          <span className="inline-flex items-center gap-1 rounded-xs border border-[#D4D5D9] bg-white px-2.5 py-0.5 text-[11px] font-extrabold tabular-nums text-[#282C3F]">
                            <ShieldCheck className="h-3.5 w-3.5 text-[#14958F]" />
                            {advice.recommendedSize} · {advice.confidencePct}% (
                            {advice.evidenceLevel} evidence)
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-3 gap-2.5 items-end">
                        <div>
                          <Label
                            htmlFor={heightId}
                            className="text-[10px] font-bold uppercase text-[#535766]"
                          >
                            Height (cm)
                          </Label>
                          <Input
                            id={heightId}
                            type="number"
                            value={heightCm}
                            onChange={(e) => setHeightCm(Number(e.target.value))}
                            className="mt-1 h-9 bg-white px-2.5 text-xs font-semibold tabular-nums"
                          />
                        </div>
                        <div>
                          <Label
                            htmlFor={weightId}
                            className="text-[10px] font-bold uppercase text-[#535766]"
                          >
                            Weight (kg)
                          </Label>
                          <Input
                            id={weightId}
                            type="number"
                            value={weightKg}
                            onChange={(e) => setWeightKg(Number(e.target.value))}
                            className="mt-1 h-9 bg-white px-2.5 text-xs font-semibold tabular-nums"
                          />
                        </div>
                        <div>
                          <Label
                            htmlFor={fitId}
                            className="text-[10px] font-bold uppercase text-[#535766]"
                          >
                            Fit
                          </Label>
                          <select
                            id={fitId}
                            value={preferredFit}
                            onChange={(e) =>
                              setPreferredFit(e.target.value as PreferredFit)
                            }
                            className="mt-1 h-9 w-full rounded-md border border-[#D4D5D9] bg-white px-2.5 text-xs font-semibold text-[#282C3F]"
                          >
                            <option value="Slim">Slim</option>
                            <option value="Regular">Regular</option>
                            <option value="Relaxed">Relaxed</option>
                          </select>
                        </div>
                      </div>

                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={recalculate}
                          disabled={loadingAdvice}
                          className="rounded-xs border border-[#FF3F6C]/30 bg-white px-3 py-1 text-[11px] font-extrabold text-[#FF3F6C] transition hover:bg-[#FFF0F4]"
                        >
                        {loadingAdvice ? "Calculating..." : "Recalculate Fit →"}
                      </button>
                      </div>

                      {advice?.rationale && (
                        <p className="text-[11px] text-[#535766]">
                          {advice.rationale}
                        </p>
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
                      Select Size (Live Stock)
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {liveProduct.variants.map((v) => {
                        const isOos =
                          v.availabilityStatus === "out_of_stock" ||
                          v.stockQty === 0;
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
                            {typeof v.stockQty === "number" && (
                              <span
                                className={`block text-[9px] font-bold tabular-nums ${
                                  isOos
                                    ? "text-[#94969F]"
                                    : v.stockQty <= 3
                                    ? "text-[#C2410C]"
                                    : "text-[#03A685]"
                                }`}
                              >
                                {isOos ? "Out of stock" : `${v.stockQty} left`}
                              </span>
                            )}
                            {isRec && !isOos && (
                              <span className="absolute -top-2 right-1 rounded-xs bg-[#282C3F] px-1 text-[9px] font-extrabold text-white">
                                BEST
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="chart" className="mt-3">
                  {hasMeasurements && (
                    <div className="overflow-x-auto rounded-lg border border-[#EAEAEC]">
                      <table className="w-full text-left text-[11px] tabular-nums">
                        <thead className="bg-[#FAFAFB] text-[#535766]">
                          <tr>
                            <th className="px-3 py-2 font-bold">Size</th>
                            <th className="px-3 py-2 font-bold">Chest (cm)</th>
                            <th className="px-3 py-2 font-bold">Waist (cm)</th>
                            <th className="px-3 py-2 font-bold">Length (cm)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F5F5F6]">
                          {liveProduct.variants.map((v) => (
                            <tr key={v.id}>
                              <td className="px-3 py-2 font-bold">
                                {v.sizeCode}
                              </td>
                              <td className="px-3 py-2">{v.chestCm ?? "—"}</td>
                              <td className="px-3 py-2">{v.waistCm ?? "—"}</td>
                              <td className="px-3 py-2">{v.lengthCm ?? "—"}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </TabsContent>
              </Tabs>

              {/* Actions */}
              <div className="space-y-2.5 pt-2">
                <div className="flex flex-col gap-2.5 sm:flex-row">
                  <Button
                    type="button"
                    size="lg"
                    disabled={selectedOutOfStock}
                    onClick={() => {
                      addToCart(liveProduct, selectedSize, {
                        recommendedSize: advice?.recommendedSize,
                        fitConfidence: advice?.confidencePct,
                      });
                      onClose();
                    }}
                    className="flex-1 bg-[#FF3F6C] text-xs font-extrabold uppercase tracking-wider text-white hover:bg-[#E62E5A] disabled:opacity-50"
                  >
                    <ShoppingBag className="h-4 w-4" />
                    {selectedOutOfStock
                      ? `Out of Stock (${selectedSize})`
                      : `Add to Bag (${selectedSize})`}
                  </Button>

                  <Button
                    type="button"
                    size="lg"
                    variant="outline"
                    onClick={handleBuildOutfitFromHere}
                    className="border-[#282C3F] text-xs font-extrabold uppercase tracking-wider text-[#282C3F]"
                  >
                    <Layers className="h-4 w-4 text-[#FF3F6C]" />
                    Build Outfit
                  </Button>

                  <Button
                    type="button"
                    size="icon-lg"
                    variant="outline"
                    onClick={() => toggleWishlist(liveProduct)}
                    aria-label="Toggle wishlist"
                    className="border-[#D4D5D9]"
                  >
                    <Heart
                      className={`h-4 w-4 ${
                        isWishlisted(liveProduct.id)
                          ? "fill-[#FF3F6C] text-[#FF3F6C]"
                          : "text-[#535766]"
                      }`}
                    />
                  </Button>
                </div>

                {myntraTarget && (
                  <a
                    href={myntraTarget.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#FF3F6C]/30 bg-[#FFF5F7] px-3 py-2 text-[11px] font-extrabold text-[#FF3F6C] transition hover:bg-[#FFE8EE]"
                  >
                    {myntraTarget.label}
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
