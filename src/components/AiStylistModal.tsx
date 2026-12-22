"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Sparkles, Wand2, X } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import type { StylistOutfitSuggestion } from "@/lib/stylist";

const QUICK_PROMPTS = [
  "Festive ethnic look for Diwali party",
  "Sharp office outfit under ₹11000",
  "Party night-out look with boots",
  "Relaxed weekend casual look",
];

export function AiStylistModal() {
  const router = useRouter();
  const {
    isStylistOpen,
    setStylistOpen,
    fitProfile,
    setFullOutfitDraft,
    showToast,
  } = useStore();

  const [query, setQuery] = useState("Party night-out look with sleek dark tones");
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<StylistOutfitSuggestion[]>([]);

  if (!isStylistOpen) return null;

  const runStylist = async (promptText: string) => {
    setLoading(true);
    try {
      const res = await fetch("/api/stylist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: promptText, fitProfile }),
      });
      const data = await res.json();
      setSuggestions(data.suggestions ?? []);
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
    showToast(`Loaded "${s.title}" into Outfit Builder`);
    router.push("/lookbook");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#EAEAEC] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#FF3F6C] to-[#FF905A] text-white">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-[#282C3F]">
                Myntra AI Stylist
              </h2>
              <p className="text-xs text-[#7E818C]">
                Describe your occasion, vibe, or budget for instant 4-piece looks
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setStylistOpen(false)}
            className="rounded-lg p-1.5 text-[#535766] hover:bg-[#F5F5F6]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-6 space-y-5">
          <div className="flex flex-wrap gap-2">
            {QUICK_PROMPTS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => {
                  setQuery(p);
                  runStylist(p);
                }}
                className="rounded-full border border-[#EAEAEC] bg-[#F5F5F6] px-3 py-1 text-xs font-semibold text-[#282C3F] hover:border-[#FF3F6C] hover:text-[#FF3F6C]"
              >
                {p}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              runStylist(query);
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="e.g. Suggest a ₹9000 ethnic festive outfit..."
              className="flex-1 rounded-lg border border-[#D4D5D9] px-3.5 py-2.5 text-sm focus:border-[#FF3F6C] focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading}
              className="flex items-center gap-1.5 rounded-lg bg-[#FF3F6C] px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-white hover:bg-[#E62E5A] disabled:opacity-60"
            >
              <Wand2 className="h-4 w-4" />
              {loading ? "Styling..." : "Curate"}
            </button>
          </form>

          {suggestions.length > 0 && (
            <div className="space-y-4">
              {suggestions.map((s, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-[#EAEAEC] p-4 hover:border-[#FF3F6C]/40 transition"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="rounded bg-[#FFF0F4] px-2 py-0.5 text-[10px] font-extrabold uppercase text-[#FF3F6C]">
                        {s.occasion}
                      </span>
                      <h3 className="mt-1 text-sm font-extrabold text-[#282C3F]">
                        {s.title}
                      </h3>
                    </div>
                    <div className="text-right">
                      <span className="rounded-full bg-[#E6F7F3] px-2.5 py-1 text-xs font-extrabold text-[#03A685]">
                        {s.harmony.score}% Harmony
                      </span>
                      <p className="mt-1 text-sm font-extrabold text-[#282C3F]">
                        ₹{s.totalPrice.toLocaleString("en-IN")}
                      </p>
                    </div>
                  </div>

                  <p className="mt-2 text-xs text-[#535766]">{s.stylistNote}</p>

                  <div className="mt-3 grid grid-cols-4 gap-2">
                    {[s.top, s.bottom, s.footwear, s.accessory].map((item) => (
                      <div
                        key={item.id}
                        className="rounded-lg border border-[#EAEAEC] bg-[#FAFAFB] p-1.5 text-center"
                      >
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          className="mx-auto h-16 w-full rounded object-cover"
                        />
                        <p className="mt-1 truncate text-[10px] font-bold text-[#282C3F]">
                          {item.brand}
                        </p>
                        <p className="truncate text-[10px] text-[#7E818C]">
                          ₹{item.price}
                        </p>
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleApplyOutfit(s)}
                    className="mt-3 w-full rounded-lg bg-[#282C3F] py-2 text-xs font-extrabold uppercase tracking-wider text-white hover:bg-[#3E4152]"
                  >
                    Open in Outfit Builder
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
