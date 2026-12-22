"use client";

import React, { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Sparkles, Wand2, X } from "lucide-react";
import { NativeDialog } from "./NativeDialog";
import { useStore } from "@/context/StoreContext";
import { DEV_PREVIEW_CATALOGUE } from "@/lib/dev-preview-catalogue";
import {
  generateStylistRecommendations,
  type StylistOutfitSuggestion,
} from "@/lib/stylist";

const QUICK_PROMPTS = [
  "Ethnic festive look",
  "Office smart formal",
  "Party night-out look",
  "Relaxed weekend casual",
];

export function AiStylistModal() {
  const router = useRouter();
  const {
    isStylistOpen,
    setStylistOpen,
    fitProfile,
    setFullOutfitDraft,
    devPreviewEnabled,
    showToast,
  } = useStore();

  const titleId = useId();
  const inputId = useId();

  const [query, setQuery] = useState("Party night-out look");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<StylistOutfitSuggestion[]>([]);

  const runStylist = async (promptText: string) => {
    setErrorMsg(null);
    setLoading(true);
    try {
      if (devPreviewEnabled) {
        const local = generateStylistRecommendations(
          promptText,
          DEV_PREVIEW_CATALOGUE,
          fitProfile
        );
        setSuggestions(local.suggestions);
        return;
      }

      const res = await fetch("/api/stylist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: promptText, fitProfile }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(
          data.error ||
            "Catalogue is unavailable. Enable Dev Preview on the homepage to test locally."
        );
        setSuggestions([]);
        return;
      }
      setSuggestions(data.suggestions ?? []);
    } catch {
      setErrorMsg("Unable to reach the look recommender service.");
    } finally {
      setLoading(false);
    }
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
                Deterministic occasion, colour-palette &amp; budget pairing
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

        <div className="overflow-y-auto p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap gap-2">
            {QUICK_PROMPTS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => {
                  setQuery(p);
                  void runStylist(p);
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
              void runStylist(query);
            }}
            className="flex flex-col gap-2 sm:flex-row"
          >
            <label htmlFor={inputId} className="sr-only">
              Describe occasion or budget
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
              disabled={loading}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#FF3F6C] px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-white hover:bg-[#E62E5A] disabled:opacity-60"
            >
              <Wand2 className="h-4 w-4" />
              {loading ? "Matching..." : "Find Looks"}
            </button>
          </form>

          {errorMsg && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-[#FFD1DC] bg-[#FFF5F7] p-3.5 text-xs text-[#282C3F]"
            >
              <AlertCircle className="h-4 w-4 shrink-0 text-[#FF3F6C]" />
              <span>{errorMsg}</span>
            </div>
          )}

          {suggestions.length > 0 && (
            <div className="space-y-4">
              {suggestions.map((s, idx) => (
                <div
                  key={idx}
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
                        {s.harmony.score}% Compatibility
                      </span>
                      <p className="mt-1 text-sm font-extrabold text-[#282C3F]">
                        ₹{s.totalPrice.toLocaleString("en-IN")}
                      </p>
                    </div>
                  </div>

                  <p className="text-xs text-[#535766]">{s.stylistNote}</p>

                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {[s.top, s.bottom, s.footwear, s.accessory].map((item) => (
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

                  <button
                    type="button"
                    onClick={() => handleApplyOutfit(s)}
                    className="w-full rounded-lg bg-[#282C3F] py-2.5 text-xs font-extrabold uppercase tracking-wider text-white hover:bg-[#3E4152]"
                  >
                    Open in Lookbook Builder
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </NativeDialog>
  );
}
