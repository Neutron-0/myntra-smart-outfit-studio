"use client";

import React, { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { AlertTriangle, Layers, ShoppingBag, SlidersHorizontal } from "lucide-react";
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
import { useStore } from "@/context/StoreContext";
import { DEV_PREVIEW_CATALOGUE } from "@/lib/dev-preview-catalogue";
import { MOTION_TRANSITIONS, fadeUpVariants } from "@/lib/motion/presets";
import { calculateSizeRecommendation } from "@/lib/size-advisor";
import {
  generateStylistRecommendations,
  type StylistOutfitSuggestion,
} from "@/lib/stylist";
import type { Occasion } from "@/lib/types";

const QUICK_PROMPTS = [
  "Party night-out look",
  "Office smart formal",
  "Relaxed weekend casual",
  "Casual under ₹7000",
];

export function AiStylistModal() {
  const router = useRouter();
  const {
    isStylistOpen,
    setStylistOpen,
    fitProfile,
    setFullOutfitDraft,
    addOutfitToCart,
    setCartOpen,
    getLocalFeedbackSkew,
    getProductWithLiveStock,
    showToast,
  } = useStore();

  const inputId = useId();
  const occId = useId();
  const budgetId = useId();
  const styleId = useId();
  const colorId = useId();

  const [query, setQuery] = useState("Party night-out look");
  const [occasion, setOccasion] = useState<Occasion | "Any">("Any");
  const [budgetInr, setBudgetInr] = useState<string>("");
  const [stylePreference, setStylePreference] = useState<
    "Balanced" | "Tailored" | "Relaxed"
  >("Balanced");
  const [preferredColor, setPreferredColor] = useState("");
  const [hasSearched, setHasSearched] = useState(false);
  const [suggestions, setSuggestions] = useState<StylistOutfitSuggestion[]>([]);

  const runRecommender = (overrideQuery?: string) => {
    const activeQuery = overrideQuery ?? query;
    const result = generateStylistRecommendations(
      {
        query: activeQuery,
        occasion,
        budgetInr: budgetInr ? Number(budgetInr) : null,
        stylePreference,
        preferredColor,
      },
      DEV_PREVIEW_CATALOGUE,
      fitProfile
    );
    setSuggestions(result.suggestions);
    setHasSearched(true);
  };

  const handleApplyOutfit = (s: StylistOutfitSuggestion) => {
    setFullOutfitDraft({
      top: s.top,
      bottom: s.bottom,
      footwear: s.footwear,
      accessory: s.accessory,
    });
    setStylistOpen(false);
    showToast(`Loaded "${s.title}" into Lookbook`);
    router.push("/lookbook");
  };

  const handleAddAllToBag = (s: StylistOutfitSuggestion) => {
    const items = [s.top, s.bottom, s.footwear, s.accessory].filter(
      (x): x is NonNullable<typeof x> => Boolean(x)
    );
    addOutfitToCart(
      items.map((item) => {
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
        const sz = liveItem.sizes.includes("Free Size")
          ? ("Free Size" as const)
          : advice && liveItem.sizes.includes(advice.recommendedSize)
          ? advice.recommendedSize
          : fitProfile?.recommendedSize &&
            liveItem.sizes.includes(fitProfile.recommendedSize)
          ? fitProfile.recommendedSize
          : firstInStock;
        return {
          product: liveItem,
          selectedSize: sz,
          recommendedSize: advice?.recommendedSize ?? fitProfile?.recommendedSize,
          fitConfidence: advice?.confidencePct,
        };
      })
    );
    setStylistOpen(false);
    setCartOpen(true);
  };

  return (
    <Dialog open={isStylistOpen} onOpenChange={setStylistOpen}>
      <DialogContent className="flex max-h-[90dvh] w-full max-w-2xl sm:max-w-2xl flex-col overflow-hidden rounded-2xl bg-white p-0 shadow-2xl">
        <DialogHeader className="border-b border-[#EAEAEC] px-5 py-4 sm:px-6 text-left">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF0F4] text-[#FF3F6C]">
              <Layers className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-base font-extrabold text-[#282C3F]">
                Smart Look Recommender
              </DialogTitle>
              <DialogDescription className="text-xs text-[#686B78]">
                Deterministic browser-side pairing from the bundled catalogue
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap gap-2">
            {QUICK_PROMPTS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => {
                  setQuery(p);
                  runRecommender(p);
                }}
                className="rounded-full border border-[#EAEAEC] bg-[#F5F5F6] px-3 py-1.5 text-xs font-semibold text-[#282C3F] transition hover:border-[#FF3F6C] hover:text-[#FF3F6C]"
              >
                {p}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              runRecommender();
            }}
            className="space-y-3"
          >
            <div className="flex flex-col gap-2 sm:flex-row">
              <Label htmlFor={inputId} className="sr-only">
                Describe occasion or look
              </Label>
              <Input
                id={inputId}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="e.g. Office smart outfit under ₹9000..."
                className="min-w-0 flex-1"
              />
              <Button
                type="submit"
                className="shrink-0 bg-[#FF3F6C] text-xs font-extrabold uppercase tracking-wider text-white hover:bg-[#E62E5A]"
              >
                <SlidersHorizontal className="h-4 w-4" />
                Find Looks
              </Button>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <div>
                <Label
                  htmlFor={occId}
                  className="text-[10px] font-bold uppercase text-[#535766]"
                >
                  Occasion
                </Label>
                <select
                  id={occId}
                  value={occasion}
                  onChange={(e) =>
                    setOccasion(e.target.value as Occasion | "Any")
                  }
                  className="mt-1 h-8 w-full rounded-lg border border-[#D4D5D9] bg-white px-2 text-xs font-semibold"
                >
                  <option value="Any">Any</option>
                  <option value="Casual">Casual</option>
                  <option value="Office">Office</option>
                  <option value="Party">Party</option>
                  <option value="Ethnic">Ethnic</option>
                </select>
              </div>
              <div>
                <Label
                  htmlFor={budgetId}
                  className="text-[10px] font-bold uppercase text-[#535766]"
                >
                  Max Budget (₹)
                </Label>
                <Input
                  id={budgetId}
                  type="number"
                  min={2000}
                  step={500}
                  value={budgetInr}
                  onChange={(e) => setBudgetInr(e.target.value)}
                  placeholder="No limit"
                  className="mt-1 h-8 px-2 text-xs font-semibold tabular-nums"
                />
              </div>
              <div>
                <Label
                  htmlFor={styleId}
                  className="text-[10px] font-bold uppercase text-[#535766]"
                >
                  Silhouette
                </Label>
                <select
                  id={styleId}
                  value={stylePreference}
                  onChange={(e) =>
                    setStylePreference(
                      e.target.value as "Balanced" | "Tailored" | "Relaxed"
                    )
                  }
                  className="mt-1 h-8 w-full rounded-lg border border-[#D4D5D9] bg-white px-2 text-xs font-semibold"
                >
                  <option value="Balanced">Balanced</option>
                  <option value="Tailored">Tailored</option>
                  <option value="Relaxed">Relaxed</option>
                </select>
              </div>
              <div>
                <Label
                  htmlFor={colorId}
                  className="text-[10px] font-bold uppercase text-[#535766]"
                >
                  Preferred Colour
                </Label>
                <Input
                  id={colorId}
                  type="text"
                  value={preferredColor}
                  onChange={(e) => setPreferredColor(e.target.value)}
                  placeholder="e.g. Black, Blue"
                  className="mt-1 h-8 px-2 text-xs font-semibold"
                />
              </div>
            </div>
          </form>

          {hasSearched && suggestions.length === 0 && (
            <div className="rounded-xl border border-dashed border-[#D4D5D9] p-6 text-center text-xs text-[#686B78]">
              No outfit combinations matched all your constraints in the current
              catalogue. Try increasing your budget or clearing the colour filter.
            </div>
          )}

          {suggestions.length > 0 && (
            <div className="space-y-4">
              {suggestions.map((s, idx) => (
                <motion.div
                  key={s.id}
                  initial="hidden"
                  animate="visible"
                  variants={fadeUpVariants}
                  transition={{ ...MOTION_TRANSITIONS.standard, delay: idx * 0.05 }}
                  className="rounded-xl border border-[#EAEAEC] p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <Badge className="bg-[#FFF0F4] text-[10px] font-extrabold uppercase text-[#FF3F6C]">
                        {s.occasion}
                      </Badge>
                      <h2 className="mt-1 text-sm font-extrabold text-[#282C3F]">
                        {s.title}
                      </h2>
                    </div>
                    <div className="text-right tabular-nums">
                      <Badge className="rounded-full bg-[#E6F7F3] px-2.5 py-1 text-xs font-extrabold text-[#03A685]">
                        {s.compatibility.overallScore}% · {s.compatibility.verdict}
                      </Badge>
                      <p className="mt-1 text-sm font-extrabold text-[#282C3F]">
                        ₹{s.totalPrice.toLocaleString("en-IN")}
                      </p>
                    </div>
                  </div>

                  <p className="text-xs text-[#535766]">{s.stylistNote}</p>

                  {s.missingWarnings.length > 0 && (
                    <div className="flex items-center gap-1.5 text-[11px] text-[#9A3412]">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#EA580C]" />
                      <span>{s.missingWarnings[0]}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {[s.top, s.bottom, s.footwear, s.accessory]
                      .filter((x): x is NonNullable<typeof x> => Boolean(x))
                      .map((item) => (
                        <div
                          key={item.id}
                          className="rounded-lg border border-[#EAEAEC] bg-[#FAFAFB] p-1.5 text-center"
                        >
                          <img
                            src={item.imageUrl}
                            alt={item.name}
                            className="mx-auto aspect-[3/4] w-full rounded object-cover"
                          />
                          <p className="mt-1 truncate text-[10px] font-bold text-[#282C3F]">
                            {item.brand}
                          </p>
                          <p className="truncate text-[10px] tabular-nums text-[#686B78]">
                            ₹{item.price.toLocaleString("en-IN")}
                          </p>
                        </div>
                      ))}
                  </div>

                  <div className="flex gap-2">
                    <Button
                      type="button"
                      onClick={() => handleApplyOutfit(s)}
                      className="flex-1 bg-[#282C3F] text-xs font-extrabold uppercase tracking-wider text-white hover:bg-[#3E4152]"
                    >
                      Load &amp; Customize
                    </Button>
                    <Button
                      type="button"
                      onClick={() => handleAddAllToBag(s)}
                      className="bg-[#FF3F6C] px-4 text-xs font-extrabold uppercase tracking-wider text-white hover:bg-[#E62E5A]"
                    >
                      <ShoppingBag className="h-3.5 w-3.5" />
                      Add Look
                    </Button>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
