"use client";

import React, { useEffect, useId, useState } from "react";
import { CheckCircle2, Ruler, X } from "lucide-react";
import { NativeDialog } from "./NativeDialog";
import { useStore } from "@/context/StoreContext";
import { calculateSizeRecommendation } from "@/lib/size-advisor";
import type { PreferredFit, SizeAdviceResult } from "@/lib/types";

export function FitProfileModal() {
  const {
    user,
    fitProfile,
    setFitProfile,
    isFitModalOpen,
    setFitModalOpen,
    showToast,
  } = useStore();

  const titleId = useId();
  const heightId = useId();
  const weightId = useId();

  const [heightCm, setHeightCm] = useState<number>(fitProfile?.heightCm ?? 174);
  const [weightKg, setWeightKg] = useState<number>(fitProfile?.weightKg ?? 70);
  const [preferredFit, setPreferredFit] = useState<PreferredFit>(
    fitProfile?.preferredFit ?? "Regular"
  );
  const [result, setResult] = useState<SizeAdviceResult | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isFitModalOpen || !fitProfile) return;
    queueMicrotask(() => {
      setHeightCm(fitProfile.heightCm);
      setWeightKg(fitProfile.weightKg);
      setPreferredFit(fitProfile.preferredFit);
    });
  }, [isFitModalOpen, fitProfile]);

  const handleCalculate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      let data: SizeAdviceResult;
      if (user) {
        const res = await fetch("/api/size-advisor", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            heightCm,
            weightKg,
            preferredFit,
            saveProfile: true,
          }),
        });
        data = res.ok
          ? ((await res.json()) as SizeAdviceResult)
          : calculateSizeRecommendation({ heightCm, weightKg, preferredFit });
      } else {
        data = calculateSizeRecommendation({ heightCm, weightKg, preferredFit });
      }

      setResult(data);
      setFitProfile({
        heightCm,
        weightKg,
        preferredFit,
        recommendedSize: data.recommendedSize,
      });
      showToast(
        `Fit Profile saved locally: ${data.recommendedSize} (${data.evidenceLevel} evidence)`
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <NativeDialog
      open={isFitModalOpen}
      onClose={() => setFitModalOpen(false)}
      ariaLabelledBy={titleId}
      className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl"
    >
      <div className="flex items-start justify-between border-b border-[#EAEAEC] pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF0F4] text-[#FF3F6C]">
            <Ruler className="h-5 w-5" />
          </div>
          <div>
            <h1 id={titleId} className="text-lg font-extrabold text-[#282C3F]">
              Smart Size &amp; Fit Confidence Advisor
            </h1>
            <p className="text-xs text-[#686B78]">
              Calculates your size estimate across garments &amp; cuts
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setFitModalOpen(false)}
          aria-label="Close Size Advisor"
          className="rounded-lg p-1.5 text-[#535766] hover:bg-[#F5F5F6]"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <form onSubmit={handleCalculate} className="mt-5 space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label
              htmlFor={heightId}
              className="block text-xs font-bold uppercase tracking-wide text-[#535766]"
            >
              Height (cm)
            </label>
            <input
              id={heightId}
              type="number"
              min={140}
              max={210}
              value={heightCm}
              onChange={(e) => setHeightCm(Number(e.target.value))}
              className="mt-1.5 w-full rounded-lg border border-[#D4D5D9] px-3 py-2.5 text-sm font-semibold tabular-nums text-[#282C3F]"
              required
            />
            <span className="mt-1 block text-[11px] tabular-nums text-[#686B78]">
              ~{Math.floor(heightCm / 30.48)}&apos;
              {Math.round((heightCm % 30.48) / 2.54)}&quot;
            </span>
          </div>
          <div>
            <label
              htmlFor={weightId}
              className="block text-xs font-bold uppercase tracking-wide text-[#535766]"
            >
              Weight (kg)
            </label>
            <input
              id={weightId}
              type="number"
              min={40}
              max={135}
              value={weightKg}
              onChange={(e) => setWeightKg(Number(e.target.value))}
              className="mt-1.5 w-full rounded-lg border border-[#D4D5D9] px-3 py-2.5 text-sm font-semibold tabular-nums text-[#282C3F]"
              required
            />
            <span className="mt-1 block text-[11px] tabular-nums text-[#686B78]">
              BMI: {(weightKg / Math.pow(heightCm / 100, 2)).toFixed(1)}
            </span>
          </div>
        </div>

        <fieldset>
          <legend className="block text-xs font-bold uppercase tracking-wide text-[#535766]">
            Preferred Fit
          </legend>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {(["Slim", "Regular", "Relaxed"] as PreferredFit[]).map((fit) => (
              <button
                key={fit}
                type="button"
                aria-pressed={preferredFit === fit}
                onClick={() => setPreferredFit(fit)}
                className={`rounded-lg border px-3 py-2.5 text-xs font-bold transition ${
                  preferredFit === fit
                    ? "border-[#FF3F6C] bg-[#FFF0F4] text-[#FF3F6C]"
                    : "border-[#D4D5D9] bg-white text-[#282C3F] hover:bg-[#F5F5F6]"
                }`}
              >
                {fit}
              </button>
            ))}
          </div>
        </fieldset>

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-[#FF3F6C] py-3 text-xs font-extrabold uppercase tracking-wider text-white transition hover:bg-[#E62E5A] disabled:opacity-60"
        >
          {loading ? "Calculating..." : "Calculate & Save Fit Profile"}
        </button>
      </form>

      {result && (
        <div className="mt-5 rounded-xl border border-[#03A685]/30 bg-[#E6F7F3]/60 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-[#03A685]" />
              <span className="text-sm font-extrabold text-[#282C3F]">
                Recommended Size: {result.recommendedSize}
              </span>
            </div>
            <span className="rounded-full bg-[#03A685] px-2.5 py-1 text-xs font-extrabold tabular-nums text-white">
              {result.confidencePct}% · {result.evidenceLevel} evidence
            </span>
          </div>
          <p className="mt-1.5 text-xs text-[#535766]">{result.rationale}</p>
          {result.limitationNote && (
            <p className="mt-1 text-[11px] text-[#686B78]">
              {result.limitationNote}
            </p>
          )}

          <div className="mt-3 grid grid-cols-4 gap-2">
            {result.sizeBreakdown.map((item) => (
              <div
                key={item.size}
                className={`rounded-lg border p-2 text-center ${
                  item.size === result.recommendedSize
                    ? "border-[#03A685] bg-white shadow-xs"
                    : "border-[#EAEAEC] bg-white/70"
                }`}
              >
                <div className="text-xs font-extrabold text-[#282C3F]">
                  {item.size}
                </div>
                <div className="text-[11px] font-bold tabular-nums text-[#03A685]">
                  {item.confidencePct}%
                </div>
                <div className="text-[10px] text-[#686B78]">{item.label}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </NativeDialog>
  );
}
