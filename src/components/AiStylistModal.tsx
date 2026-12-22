"use client";

import React, { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, ShoppingBag, Sparkles, Wand2, X } from "lucide-react";
import { NativeDialog } from "./NativeDialog";
import { useStore } from "@/context/StoreContext";
import { DEV_PREVIEW_CATALOGUE } from "@/lib/dev-preview-catalogue";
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
    addToCart,
    showToast,
  } = useStore();

  const titleId = useId();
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
    for (const item of items) {
      const sz = item.sizes.includes("Free Size")
        ? "Free Size"
        : fitProfile?.recommendedSize &&
          item.sizes.includes(fitProfile.recommendedSize)
        ? fitProfile.recommendedSize
        : item.sizes[0] ?? "M";
      addToCart(item, sz, { recommendedSize: fitProfile?.recommendedSize });
    }
    setStylistOpen(false);
  };

  return (
    <NativeDialog
      open={isStylistOpen}
      onClose={() => setStylistOpen(false)}
      ariaLabelledBy={titleId}
      className="w-full max-w-2xl rounded-2xl bg-white shadow-2xl"
    >
      <div className="flex max-h-[90dvh] flex-col">
        <div className="flex items-center justify-between border-b border-[#EAEAEC] px-5 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF0F4] text-[#FF3F6C]">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h1 id={titleId} className="text-base font-extrabold text-[#282C3F]">
                Smart Look Recommender
              </h1>
              <p className="text-xs text-[#686B78]">
                Deterministic browser-side pairing from the bundled catalogue
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setStylistOpen(false)}
            aria-label="Close Look Recommender"
            className="rounded-lg p-1.5 text-[#535766] hover:bg-[#F5F5F6]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap gap-2">
            {QUICK_PROMPTS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => {
                  setQuery(p);
                  runRecommender(p);
                }}
                className="rounded-full border border-[#EAEAEC] bg-[#F5F5F6] px-3 py-1.5 text-xs font-semibold text-[#282C3F] hover:border-[#FF3F6C] hover:text-[#FF3F6C]"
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
              <label htmlFor={inputId} className="sr-only">
                Describe occasion or look
              </label>
              <input
                id={inputId}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="e.g. Office smart outfit under ₹9000..."
                className="min-w-0 flex-1 rounded-lg border border-[#D4D5D9] px-3.5 py-2.5 text-sm text-[#282C3F]"
              />
              <button
                type="submit"
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#FF3F6C] px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-white hover:bg-[#E62E5A]"
              >
                <Wand2 className="h-4 w-4" />
                Find Looks
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <div>
                <label
                  htmlFor={occId}
                  className="block text-[10px] font-bold uppercase text-[#535766]"
                >
                  Occasion
                </label>
                <select
                  id={occId}
                  value={occasion}
                  onChange={(e) =>
                    setOccasion(e.target.value as Occasion | "Any")
                  }
                  className="mt-1 w-full rounded-lg border border-[#D4D5D9] px-2 py-1.5 text-xs font-semibold"
                >
                  <option value="Any">Any</option>
                  <option value="Casual">Casual</option>
                  <option value="Office">Office</option>
                  <option value="Party">Party</option>
                  <option value="Ethnic">Ethnic</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor={budgetId}
                  className="block text-[10px] font-bold uppercase text-[#535766]"
                >
                  Max Budget (₹)
                </label>
                <input
                  id={budgetId}
                  type="number"
                  min={2000}
                  step={500}
                  value={budgetInr}
                  onChange={(e) => setBudgetInr(e.target.value)}
                  placeholder="No limit"
                  className="mt-1 w-full rounded-lg border border-[#D4D5D9] px-2 py-1.5 text-xs font-semibold tabular-nums"
                />
              </div>
              <div>
                <label
                  htmlFor={styleId}
                  className="block text-[10px] font-bold uppercase text-[#535766]"
                >
                  Silhouette
                </label>
                <select
                  id={styleId}
                  value={stylePreference}
                  onChange={(e) =>
                    setStylePreference(
                      e.target.value as "Balanced" | "Tailored" | "Relaxed"
                    )
                  }
                  className="mt-1 w-full rounded-lg border border-[#D4D5D9] px-2 py-1.5 text-xs font-semibold"
                >
                  <option value="Balanced">Balanced</option>
                  <option value="Tailored">Tailored</option>
                  <option value="Relaxed">Relaxed</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor={colorId}
                  className="block text-[10px] font-bold uppercase text-[#535766]"
                >
                  Preferred Colour
                </label>
                <input
                  id={colorId}
                  type="text"
                  value={preferredColor}
                  onChange={(e) => setPreferredColor(e.target.value)}
                  placeholder="e.g. Black, Blue"
                  className="mt-1 w-full rounded-lg border border-[#D4D5D9] px-2 py-1.5 text-xs font-semibold"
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
              {suggestions.map((s) => (
                <div
                  key={s.id}
                  className="rounded-xl border border-[#EAEAEC] p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="rounded bg-[#FFF0F4] px-2 py-0.5 text-[10px] font-extrabold uppercase text-[#FF3F6C]">
                        {s.occasion}
                      </span>
                      <h2 className="mt-1 text-sm font-extrabold text-[#282C3F]">
                        {s.title}
                      </h2>
                    </div>
                    <div className="text-right tabular-nums">
                      <span className="rounded-full bg-[#E6F7F3] px-2.5 py-1 text-xs font-extrabold text-[#03A685]">
                        {s.compatibility.overallScore}% · {s.compatibility.verdict}
                      </span>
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
                    <button
                      type="button"
                      onClick={() => handleApplyOutfit(s)}
                      className="flex-1 rounded-lg bg-[#282C3F] py-2.5 text-xs font-extrabold uppercase tracking-wider text-white hover:bg-[#3E4152]"
                    >
                      Load &amp; Customize
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAddAllToBag(s)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#FF3F6C] px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-white hover:bg-[#E62E5A]"
                    >
                      <ShoppingBag className="h-3.5 w-3.5" />
                      Add Look
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </NativeDialog>
  );
}
