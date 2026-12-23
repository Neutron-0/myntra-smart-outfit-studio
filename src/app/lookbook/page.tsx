"use client";

import React, { Suspense, useEffect, useId, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertCircle,
  Bookmark,
  Check,
  Copy,
  Layers,
  Pencil,
  RotateCcw,
  Search,
  ShoppingBag,
  Sparkles,
  Trash2,
} from "lucide-react";
import { AnimatedValue } from "@/components/motion/MotionPrimitives";
import { LookbookConnectorVector } from "@/components/motion/FashionVectors";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { OutfitDraft, useStore } from "@/context/StoreContext";
import { DEV_PREVIEW_CATALOGUE } from "@/lib/dev-preview-catalogue";
import { MOTION_TRANSITIONS, slotPopVariants } from "@/lib/motion/presets";
import { evaluateOutfitCompatibility } from "@/lib/outfit-compatibility";
import {
  decodeOutfitShareParams,
  encodeOutfitShareParams,
} from "@/lib/outfit-share";
import { calculateSizeRecommendation } from "@/lib/size-advisor";
import type { Occasion, Product } from "@/lib/types";

const SLOTS: Array<{
  key: keyof OutfitDraft;
  category: Product["category"];
  label: string;
}> = [
  { key: "top", category: "Tops", label: "Top / Kurta" },
  { key: "bottom", category: "Bottoms", label: "Bottoms" },
  { key: "footwear", category: "Footwear", label: "Footwear" },
  { key: "accessory", category: "Accessories", label: "Accessory" },
];

function LookbookContent() {
  const searchParams = useSearchParams();

  const {
    outfitDraft,
    setOutfitSlot,
    setFullOutfitDraft,
    clearOutfitDraft,
    savedOutfits,
    saveLocalOutfit,
    deleteLocalOutfit,
    addOutfitToCart,
    setCartOpen,
    fitProfile,
    getLocalFeedbackSkew,
    getProductWithLiveStock,
    setStylistOpen,
    showToast,
  } = useStore();

  const titleInputId = useId();
  const occasionSelectId = useId();
  const budgetInputId = useId();
  const pickerSearchId = useId();

  const [catalog] = useState<Product[]>(DEV_PREVIEW_CATALOGUE);
  const [activeSlot, setActiveSlot] = useState<keyof OutfitDraft>("top");
  const [pickerSearch, setPickerSearch] = useState("");
  const [pickerOccasion, setPickerOccasion] = useState<Occasion | "All">("All");
  const [editingOutfitId, setEditingOutfitId] = useState<string | null>(null);
  const [title, setTitle] = useState("My Custom Look");
  const [occasion, setOccasion] = useState<Occasion>("Casual");
  const [budgetInr, setBudgetInr] = useState<string>("");
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [missingWarning, setMissingWarning] = useState<string | null>(null);

  // Reconstruct client-only shareable outfit URL in any fresh browser
  useEffect(() => {
    const decoded = decodeOutfitShareParams(searchParams, catalog);
    if (!decoded.hasShareParams) return;

    queueMicrotask(() => {
      setFullOutfitDraft(decoded.draft);
      setOccasion(decoded.occasion);
      if (decoded.title) setTitle(decoded.title);
      if (decoded.missingRefs.length > 0) {
        setMissingWarning(
          `Some shared items were unavailable in the catalogue (${decoded.missingRefs.join(", ")}).`
        );
      } else {
        setMissingWarning(null);
      }
      showToast("Reconstructed shared outfit from URL");
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const selectedItems = useMemo(
    () =>
      Object.values(outfitDraft).filter((p): p is Product => p !== null),
    [outfitDraft]
  );

  const compatibility = useMemo(
    () =>
      evaluateOutfitCompatibility(selectedItems, {
        targetOccasion: occasion,
        budgetInr: budgetInr ? Number(budgetInr) : null,
      }),
    [selectedItems, occasion, budgetInr]
  );

  const totalPrice = selectedItems.reduce((s, p) => s + p.price, 0);
  const totalMrp = selectedItems.reduce((s, p) => s + p.mrp, 0);
  const savings = totalMrp - totalPrice;

  const activeCategory =
    SLOTS.find((s) => s.key === activeSlot)?.category ?? "Tops";

  const slotProducts = useMemo(() => {
    let list = catalog.filter((p) => p.category === activeCategory);
    if (pickerOccasion !== "All") {
      list = list.filter((p) => p.occasion === pickerOccasion);
    }
    if (pickerSearch.trim()) {
      const q = pickerSearch.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.color.toLowerCase().includes(q)
      );
    }
    return list;
  }, [catalog, activeCategory, pickerOccasion, pickerSearch]);

  const handleSaveOutfit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedItems.length < 2) {
      showToast("Select at least 2 items before saving an outfit.");
      return;
    }
    const saved = saveLocalOutfit({
      id: editingOutfitId ?? undefined,
      title: title.trim() || "Custom Look",
      occasion,
      draft: outfitDraft,
    });
    setEditingOutfitId(saved.id);
    const queryStr = encodeOutfitShareParams(outfitDraft, occasion, title);
    setShareUrl(`${window.location.origin}/lookbook?${queryStr}`);
    showToast(
      editingOutfitId
        ? `Updated "${saved.title}" in browser storage`
        : `Saved "${saved.title}" to local demo looks`
    );
  };

  const handleGenerateShareLink = async () => {
    if (selectedItems.length === 0) {
      showToast("Add at least one item to generate a share link.");
      return;
    }
    const queryStr = encodeOutfitShareParams(outfitDraft, occasion, title);
    const url = `${window.location.origin}/lookbook?${queryStr}`;
    setShareUrl(url);
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      showToast("Shareable outfit link copied!");
    } catch {
      showToast("Share link generated below");
    }
  };

  const handleAddOutfitToBag = () => {
    if (selectedItems.length === 0) {
      showToast("Select items in your outfit first.");
      return;
    }
    const itemsToAdd = selectedItems.map((item) => {
      const liveItem = getProductWithLiveStock(item);
      const advice =
        fitProfile && liveItem.category !== "Accessories"
          ? calculateSizeRecommendation(
              fitProfile,
              liveItem.garmentFit,
              getLocalFeedbackSkew(liveItem.id),
              liveItem.variants
            )
          : null;
      const firstInStock =
        liveItem.variants.find(
          (v) => v.availabilityStatus !== "out_of_stock" && v.stockQty !== 0
        )?.sizeCode ??
        liveItem.sizes[0] ??
        "M";
      const size = liveItem.sizes.includes("Free Size")
        ? ("Free Size" as const)
        : advice && liveItem.sizes.includes(advice.recommendedSize)
        ? advice.recommendedSize
        : fitProfile?.recommendedSize &&
          liveItem.sizes.includes(fitProfile.recommendedSize)
        ? fitProfile.recommendedSize
        : firstInStock;
      return {
        product: liveItem,
        selectedSize: size,
        recommendedSize: advice?.recommendedSize ?? fitProfile?.recommendedSize,
        fitConfidence: advice?.confidencePct,
      };
    });
    addOutfitToCart(itemsToAdd);
    setCartOpen(true);
  };

  const handleRestoreSaved = (savedId: string) => {
    const found = savedOutfits.find((o) => o.id === savedId);
    if (!found) return;
    const byId = new Map(catalog.map((p) => [p.id, p]));
    setFullOutfitDraft({
      top: found.topId ? byId.get(found.topId) ?? null : null,
      bottom: found.bottomId ? byId.get(found.bottomId) ?? null : null,
      footwear: found.footwearId ? byId.get(found.footwearId) ?? null : null,
      accessory: found.accessoryId ? byId.get(found.accessoryId) ?? null : null,
    });
    setTitle(found.title);
    setOccasion(found.occasion);
    setEditingOutfitId(found.id);
    showToast(`Restored "${found.title}"`);
  };

  const byId = useMemo(
    () => new Map(catalog.map((p) => [p.id, p])),
    [catalog]
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#282C3F]">
            Interactive Outfit Studio
          </h1>
          <p className="mt-1 text-sm text-[#535766]">
            Compose Top + Bottom + Footwear + Accessory, inspect weighted
            compatibility, and share client-side links.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setStylistOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#FF3F6C] bg-[#FFF0F4] px-3.5 py-2 text-xs font-extrabold text-[#FF3F6C]"
          >
            <Sparkles className="h-4 w-4" />
            Smart Look Recommender
          </button>
          <button
            type="button"
            onClick={() => {
              clearOutfitDraft();
              setEditingOutfitId(null);
              setShareUrl(null);
              setMissingWarning(null);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4D5D9] px-3.5 py-2 text-xs font-bold text-[#535766] hover:bg-[#F5F5F6]"
          >
            <RotateCcw className="h-4 w-4" />
            Clear Canvas
          </button>
        </div>
      </div>

      {missingWarning && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-[#FDBA74] bg-[#FFF7ED] px-4 py-3 text-xs font-semibold text-[#9A3412]"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{missingWarning}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Outfit Composition & Explainable Compatibility */}
        <section className="space-y-5 rounded-2xl border border-[#EAEAEC] bg-[#FAFAFB] p-5 lg:col-span-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#282C3F]">
              <Layers className="h-4 w-4 text-[#FF3F6C]" />
              Outfit Canvas ({selectedItems.length}/4)
            </span>
            <LookbookConnectorVector activeCount={selectedItems.length} />
            {compatibility.insufficientData ? (
              <span className="rounded-full bg-[#F5F5F6] px-3 py-1 text-xs font-bold text-[#535766]">
                {compatibility.verdict}
              </span>
            ) : (
              <span className="rounded-full bg-[#E6F7F3] px-3 py-1 text-xs font-extrabold tabular-nums text-[#03A685]">
                {compatibility.overallScore}% · {compatibility.verdict}
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            {SLOTS.map((slot) => {
              const item = outfitDraft[slot.key];
              const isSelected = activeSlot === slot.key;
              return (
                <div
                  key={slot.key}
                  className={`rounded-xl border p-3 transition ${
                    isSelected
                      ? "border-[#FF3F6C] bg-white shadow-sm ring-1 ring-[#FF3F6C]/30"
                      : "border-[#EAEAEC] bg-white hover:border-[#282C3F]/40"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <button
                      type="button"
                      onClick={() => setActiveSlot(slot.key)}
                      className="text-left text-[10px] font-extrabold uppercase tracking-wider text-[#686B78] hover:text-[#282C3F]"
                    >
                      {slot.label}
                    </button>
                    {item && (
                      <button
                        type="button"
                        onClick={() => setOutfitSlot(slot.key, null)}
                        className="text-[10px] font-bold text-[#FF3F6C] hover:underline"
                      >
                        Remove
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveSlot(slot.key)}
                    className="mt-2 block w-full text-left"
                  >
                    <AnimatePresence mode="wait">
                      {item ? (
                        <motion.div
                          key={item.id}
                          variants={slotPopVariants}
                          initial="initial"
                          animate="animate"
                          exit="exit"
                        >
                          <img
                            src={item.imageUrl}
                            alt={item.name}
                            className="aspect-[3/4] w-full rounded-lg bg-[#F5F5F6] object-cover"
                          />
                          <p className="mt-1.5 truncate text-xs font-extrabold text-[#282C3F]">
                            {item.brand}
                          </p>
                          <p className="truncate text-[11px] text-[#535766]">
                            {item.name}
                          </p>
                          <p className="mt-0.5 text-xs font-extrabold tabular-nums text-[#282C3F]">
                            ₹{item.price.toLocaleString("en-IN")}
                          </p>
                        </motion.div>
                      ) : (
                        <motion.div
                          key="empty"
                          variants={slotPopVariants}
                          initial="initial"
                          animate="animate"
                          exit="exit"
                          className="flex aspect-[3/4] flex-col items-center justify-center rounded-lg border border-dashed border-[#D4D5D9] bg-[#F5F5F6]/50 p-2 text-center"
                        >
                          <span className="text-xs font-bold text-[#535766]">
                            + Pick {slot.label}
                          </span>
                          <span className="text-[10px] text-[#686B78]">
                            Tap to browse
                          </span>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </button>
                </div>
              );
            })}
          </div>

          {/* Explainable Compatibility Breakdown */}
          <div className="space-y-3 rounded-xl border border-[#EAEAEC] bg-white p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#282C3F]">
                Compatibility Breakdown
              </p>
              {!compatibility.insufficientData && compatibility.overallScore !== null && (
                <span className="text-xs font-extrabold tabular-nums text-[#282C3F]">
                  {compatibility.overallScore}/100
                </span>
              )}
            </div>
            {!compatibility.insufficientData && compatibility.overallScore !== null && (
              <Progress
                value={compatibility.overallScore}
                className="h-1.5 bg-[#F5F5F6] **:data-[slot=progress-indicator]:bg-[#FF3F6C]"
              />
            )}
            <p className="text-xs text-[#535766] leading-relaxed">
              {compatibility.summaryExplanation}
            </p>

            <div className="space-y-2 text-xs">
              {Object.values(compatibility.dimensions).map((dim) => (
                <div
                  key={dim.label}
                  className="flex items-start justify-between gap-2 border-t border-[#F5F5F6] pt-2"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-[#282C3F]">{dim.label}</p>
                    <p className="text-[11px] text-[#686B78]">{dim.detail}</p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                      dim.status === "Strong" ||
                      dim.status === "Complete" ||
                      dim.status === "Within Budget"
                        ? "bg-[#E6F7F3] text-[#03A685]"
                        : dim.status === "Good" || dim.status === "Not Set"
                        ? "bg-[#F5F5F6] text-[#282C3F]"
                        : "bg-[#FFF4E5] text-[#EA580C]"
                    }`}
                  >
                    {dim.status}
                  </span>
                </div>
              ))}
            </div>

            {compatibility.improvements.length > 0 && (
              <div className="rounded-lg bg-[#FAFAFB] p-2.5 text-[11px] text-[#535766]">
                <strong className="text-[#282C3F]">Suggested Polish:</strong>{" "}
                {compatibility.improvements[0]}
              </div>
            )}
          </div>

          {/* Pricing + Save & Client-Only Share */}
          <div className="space-y-3 rounded-xl border border-[#EAEAEC] bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-[#686B78]">
                  Combined Outfit Price
                </p>
                <div className="flex items-baseline gap-2 tabular-nums">
                  <AnimatedValue
                    valueKey={totalPrice}
                    className="text-xl font-extrabold text-[#282C3F]"
                  >
                    ₹{totalPrice.toLocaleString("en-IN")}
                  </AnimatedValue>
                  {savings > 0 && (
                    <Badge className="bg-[#E6F7F3] text-xs font-bold text-[#03A685]">
                      Save ₹{savings.toLocaleString("en-IN")}
                    </Badge>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={handleAddOutfitToBag}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#282C3F] px-3.5 py-2.5 text-xs font-extrabold uppercase text-white hover:bg-[#3E4152]"
              >
                <ShoppingBag className="h-3.5 w-3.5" />
                Add Look to Bag
              </button>
            </div>

            <form
              onSubmit={handleSaveOutfit}
              className="space-y-3 border-t border-[#EAEAEC] pt-3"
            >
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <div className="sm:col-span-1">
                  <label
                    htmlFor={titleInputId}
                    className="block text-[11px] font-bold uppercase text-[#535766]"
                  >
                    Outfit Name
                  </label>
                  <input
                    id={titleInputId}
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                    minLength={2}
                    className="mt-1 w-full rounded-lg border border-[#D4D5D9] px-2.5 py-2 text-xs font-semibold"
                  />
                </div>
                <div>
                  <label
                    htmlFor={occasionSelectId}
                    className="block text-[11px] font-bold uppercase text-[#535766]"
                  >
                    Occasion
                  </label>
                  <select
                    id={occasionSelectId}
                    value={occasion}
                    onChange={(e) => setOccasion(e.target.value as Occasion)}
                    className="mt-1 w-full rounded-lg border border-[#D4D5D9] px-2.5 py-2 text-xs font-semibold"
                  >
                    <option value="Casual">Casual</option>
                    <option value="Ethnic">Ethnic</option>
                    <option value="Party">Party</option>
                    <option value="Office">Office</option>
                  </select>
                </div>
                <div>
                  <label
                    htmlFor={budgetInputId}
                    className="block text-[11px] font-bold uppercase text-[#535766]"
                  >
                    Budget (₹)
                  </label>
                  <input
                    id={budgetInputId}
                    type="number"
                    min={1000}
                    step={500}
                    value={budgetInr}
                    onChange={(e) => setBudgetInr(e.target.value)}
                    placeholder="Optional"
                    className="mt-1 w-full rounded-lg border border-[#D4D5D9] px-2.5 py-2 text-xs font-semibold tabular-nums"
                  />
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  type="submit"
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#FF3F6C] py-2.5 text-xs font-extrabold uppercase tracking-wider text-white hover:bg-[#E62E5A]"
                >
                  <Bookmark className="h-4 w-4" />
                  {editingOutfitId ? "Update Saved Look" : "Save Locally"}
                </button>
                <button
                  type="button"
                  onClick={handleGenerateShareLink}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#D4D5D9] px-3.5 py-2.5 text-xs font-extrabold text-[#282C3F] hover:bg-[#F5F5F6]"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#03A685]" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" /> Share URL
                    </>
                  )}
                </button>
              </div>
              <p className="text-[10px] text-[#686B78]">
                Saved outfits persist in this browser&apos;s localStorage. Share
                URLs reconstruct the outfit from product identifiers without
                exposing personal data.
              </p>
            </form>

            {shareUrl && (
              <div className="rounded-lg border border-[#FFD1DC] bg-[#FFF5F7] p-2.5 text-[11px] text-[#282C3F] break-all">
                <span className="font-bold text-[#FF3F6C]">Share Link: </span>
                <span className="font-mono">{shareUrl}</span>
              </div>
            )}
          </div>
        </section>

        {/* Right: Slot Product Picker with Filter & Search */}
        <section className="space-y-4 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EAEAEC] pb-3">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#282C3F]">
              Select {activeCategory}
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {SLOTS.map((s) => (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => setActiveSlot(s.key)}
                  className={`rounded-full px-3 py-1 text-xs font-bold ${
                    activeSlot === s.key
                      ? "bg-[#FF3F6C] text-white"
                      : "bg-[#F5F5F6] text-[#535766]"
                  }`}
                >
                  {s.category}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 max-w-xs">
              <label htmlFor={pickerSearchId} className="sr-only">
                Search slot products
              </label>
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#686B78]"
                aria-hidden="true"
              />
              <input
                id={pickerSearchId}
                type="search"
                value={pickerSearch}
                onChange={(e) => setPickerSearch(e.target.value)}
                placeholder={`Filter ${activeCategory.toLowerCase()}...`}
                className="w-full rounded-lg border border-[#D4D5D9] bg-[#F5F5F6] py-1.5 pl-8 pr-3 text-xs focus:bg-white"
              />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(["All", "Casual", "Office", "Party", "Ethnic"] as const).map(
                (occ) => (
                  <button
                    key={occ}
                    type="button"
                    onClick={() => setPickerOccasion(occ)}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                      pickerOccasion === occ
                        ? "bg-[#282C3F] text-white"
                        : "border border-[#EAEAEC] text-[#535766]"
                    }`}
                  >
                    {occ}
                  </button>
                )
              )}
            </div>
          </div>

          {slotProducts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#D4D5D9] p-10 text-center text-xs text-[#686B78]">
              No {activeCategory.toLowerCase()} matched those filters.
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
              {slotProducts.map((item) => {
                const isSelected = outfitDraft[activeSlot]?.id === item.id;
                return (
                  <motion.button
                    key={item.id}
                    type="button"
                    whileHover={{ y: -2 }}
                    transition={MOTION_TRANSITIONS.fast}
                    onClick={() => setOutfitSlot(activeSlot, item)}
                    className={`rounded-xl border p-3 text-left transition ${
                      isSelected
                        ? "border-[#FF3F6C] bg-[#FFF5F7] shadow-sm"
                        : "border-[#EAEAEC] bg-white hover:border-[#282C3F]/40"
                    }`}
                  >
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="aspect-[3/4] w-full rounded-lg bg-[#F5F5F6] object-cover"
                    />
                    <div className="mt-2">
                      <div className="flex items-center justify-between gap-1">
                        <span className="truncate text-[10px] font-extrabold uppercase text-[#686B78]">
                          {item.brand}
                        </span>
                        <span className="shrink-0 rounded bg-[#F5F5F6] px-1.5 py-0.5 text-[10px] font-bold text-[#535766]">
                          {item.occasion}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-xs font-bold text-[#282C3F]">
                        {item.name}
                      </p>
                      <p className="mt-1 text-xs font-extrabold tabular-nums text-[#282C3F]">
                        ₹{item.price.toLocaleString("en-IN")}
                      </p>
                    </div>
                  </motion.button>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Locally Saved Outfits */}
      <section className="space-y-4 border-t border-[#EAEAEC] pt-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-extrabold text-[#282C3F]">
            Locally Saved Outfits ({savedOutfits.length})
          </h2>
          <span className="text-xs text-[#686B78]">
            Demo persistence — stored in this browser
          </span>
        </div>

        {savedOutfits.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#D4D5D9] p-8 text-center text-xs text-[#686B78]">
            No outfits saved yet. Build a look above and click{" "}
            <strong>Save Locally</strong>.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {savedOutfits.map((o) => {
              const items = [
                o.topId ? byId.get(o.topId) : null,
                o.bottomId ? byId.get(o.bottomId) : null,
                o.footwearId ? byId.get(o.footwearId) : null,
                o.accessoryId ? byId.get(o.accessoryId) : null,
              ].filter((x): x is Product => Boolean(x));
              const sum = items.reduce((acc, p) => acc + p.price, 0);

              return (
                <div
                  key={o.id}
                  className="space-y-3 rounded-xl border border-[#EAEAEC] bg-white p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="rounded bg-[#FFF0F4] px-2 py-0.5 text-[10px] font-extrabold uppercase text-[#FF3F6C]">
                        {o.occasion}
                      </span>
                      <h3 className="mt-1 truncate text-sm font-extrabold text-[#282C3F]">
                        {o.title}
                      </h3>
                      <p className="text-[11px] text-[#686B78]">
                        {o.savesCount} {o.savesCount === 1 ? "save" : "saves"}
                      </p>
                    </div>
                    <span className="shrink-0 text-sm font-extrabold tabular-nums text-[#282C3F]">
                      ₹{sum.toLocaleString("en-IN")}
                    </span>
                  </div>

                  <div className="grid grid-cols-4 gap-1.5">
                    {items.map((p) => (
                      <img
                        key={p.id}
                        src={p.imageUrl}
                        alt={p.name}
                        className="aspect-[3/4] w-full rounded bg-[#F5F5F6] object-cover"
                      />
                    ))}
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleRestoreSaved(o.id)}
                      className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-[#282C3F] py-2 text-[11px] font-extrabold text-white hover:bg-[#3E4152]"
                    >
                      <Pencil className="h-3 w-3" />
                      Restore / Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteLocalOutfit(o.id)}
                      aria-label={`Delete ${o.title}`}
                      className="rounded-lg border border-[#D4D5D9] px-2.5 py-2 text-[#535766] hover:border-[#FF3F6C] hover:text-[#FF3F6C]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

export default function LookbookPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl p-8 text-sm font-bold text-[#686B78]">
          Loading Outfit Studio...
        </div>
      }
    >
      <LookbookContent />
    </Suspense>
  );
}
