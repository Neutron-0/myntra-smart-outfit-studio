"use client";

import React, { useEffect, useId, useState } from "react";
import { motion } from "motion/react";
import { CheckCircle2 } from "lucide-react";
import { FitTapeVector } from "@/components/motion/FashionVectors";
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
import { MOTION_TRANSITIONS } from "@/lib/motion/presets";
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
        if (res.ok) {
          const raw = await res.json();
          data = (raw?.success ? raw.data : raw) as SizeAdviceResult;
        } else {
          data = calculateSizeRecommendation({ heightCm, weightKg, preferredFit });
        }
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
    <Dialog open={isFitModalOpen} onOpenChange={setFitModalOpen}>
      <DialogContent className="max-h-[90dvh] w-full max-w-lg sm:max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
        <DialogHeader className="border-b border-[#EAEAEC] pb-4 text-left">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-sm bg-[#F5F5F6]">
              <FitTapeVector className="h-9 w-9" />
            </div>
            <div>
              <DialogTitle className="text-lg font-extrabold text-[#282C3F]">
                Smart Size &amp; Fit Confidence Advisor
              </DialogTitle>
              <DialogDescription className="text-xs text-[#686B78]">
                Calculates your size estimate across garments &amp; cuts
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleCalculate} className="mt-2 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label
                htmlFor={heightId}
                className="text-xs font-bold uppercase tracking-wide text-[#535766]"
              >
                Height (cm)
              </Label>
              <Input
                id={heightId}
                type="number"
                min={140}
                max={210}
                value={heightCm}
                onChange={(e) => setHeightCm(Number(e.target.value))}
                className="mt-1.5 font-semibold tabular-nums"
                required
              />
              <span className="mt-1 block text-[11px] tabular-nums text-[#686B78]">
                {heightCm > 0
                  ? `~${Math.floor(heightCm / 30.48)}'${Math.round((heightCm % 30.48) / 2.54)}"`
                  : "Enter height (cm)"}
              </span>
            </div>
            <div>
              <Label
                htmlFor={weightId}
                className="text-xs font-bold uppercase tracking-wide text-[#535766]"
              >
                Weight (kg)
              </Label>
              <Input
                id={weightId}
                type="number"
                min={40}
                max={135}
                value={weightKg}
                onChange={(e) => setWeightKg(Number(e.target.value))}
                className="mt-1.5 font-semibold tabular-nums"
                required
              />
              <span className="mt-1 block text-[11px] tabular-nums text-[#686B78]">
                {heightCm > 0 && weightKg > 0
                  ? `BMI: ${(weightKg / Math.pow(heightCm / 100, 2)).toFixed(1)}`
                  : "BMI: —"}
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

          <Button
            type="submit"
            disabled={loading}
            size="lg"
            className="w-full bg-[#FF3F6C] text-xs font-extrabold uppercase tracking-wider text-white hover:bg-[#E62E5A]"
          >
            {loading ? "Calculating..." : "Calculate & Save Fit Profile"}
          </Button>
        </form>

        {result && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={MOTION_TRANSITIONS.standard}
            className="mt-2 rounded-sm border border-[#EAEAEC] bg-[#FAFAFB] p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-[#14958F]" />
                <span className="text-sm font-extrabold text-[#282C3F]">
                  Recommended Size: {result.recommendedSize}
                </span>
              </div>
              <Badge className="rounded-xs border border-[#D4D5D9] bg-white px-2.5 py-1 text-xs font-extrabold tabular-nums text-[#282C3F]">
                {result.confidencePct}% · {result.evidenceLevel} evidence
              </Badge>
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
                  className={`rounded-xs border p-2 text-center ${
                    item.size === result.recommendedSize
                      ? "border-[#282C3F] bg-white shadow-xs"
                      : "border-[#EAEAEC] bg-white/70"
                  }`}
                >
                  <div className="text-xs font-extrabold text-[#282C3F]">
                    {item.size}
                  </div>
                  <div className="text-[11px] font-bold tabular-nums text-[#14958F]">
                    {item.confidencePct}%
                  </div>
                  <div className="text-[10px] text-[#686B78]">{item.label}</div>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </DialogContent>
    </Dialog>
  );
}
