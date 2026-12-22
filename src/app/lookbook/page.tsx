"use client";

import React, { Suspense, useEffect, useId, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  Bookmark,
  Check,
  Copy,
  Layers,
  RotateCcw,
  ShoppingBag,
  Sparkles,
} from "lucide-react";
import { OutfitDraft, useStore } from "@/context/StoreContext";
import { DEV_PREVIEW_CATALOGUE } from "@/lib/dev-preview-catalogue";
import { scoreOutfitHarmony } from "@/lib/stylist";
import type { Occasion, OutfitRecord, Product } from "@/lib/types";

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
  const outfitParam = searchParams.get("outfit");

  const {
    user,
    setAuthModalOpen,
    outfitDraft,
    setOutfitSlot,
    setFullOutfitDraft,
    clearOutfitDraft,
    addToCart,
    fitProfile,
    setStylistOpen,
    devPreviewEnabled,
    showToast,
  } = useStore();

  const titleInputId = useId();
  const occasionSelectId = useId();

  const [catalog, setCatalog] = useState<Product[]>([]);
  const [savedOutfits, setSavedOutfits] = useState<OutfitRecord[]>([]);
  const [activeSlot, setActiveSlot] = useState<keyof OutfitDraft>("top");
  const [title, setTitle] = useState("My Custom Look");
  const [occasion, setOccasion] = useState<Occasion>("Casual");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [lastShareCode, setLastShareCode] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (devPreviewEnabled) {
      queueMicrotask(() => {
        setCatalog(DEV_PREVIEW_CATALOGUE);
        setSavedOutfits([]);
      });
      return;
    }

    let active = true;
    Promise.all([fetch("/api/products"), fetch("/api/outfits")])
      .then(async ([prodRes, outRes]) => {
        const prodData = prodRes.ok ? await prodRes.json() : { products: [] };
        const outData = outRes.ok ? await outRes.json() : { outfits: [] };
        if (active) {
          setCatalog(prodData.products ?? []);
          setSavedOutfits(outData.outfits ?? []);
        }
      })
      .catch(() => {
        // handled via empty states
      });
    return () => {
      active = false;
    };
  }, [devPreviewEnabled]);

  useEffect(() => {
    if (!outfitParam || devPreviewEnabled) return;
    fetch(`/api/outfits/${encodeURIComponent(outfitParam)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.outfit?.items) {
          setFullOutfitDraft({
            top: data.outfit.items.top,
            bottom: data.outfit.items.bottom,
            footwear: data.outfit.items.footwear,
            accessory: data.outfit.items.accessory,
          });
          setTitle(data.outfit.title);
          setOccasion(data.outfit.occasion);
          setLastShareCode(data.outfit.shareCode);
          showToast(`Loaded shared outfit "${data.outfit.title}"`);
        }
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [outfitParam, devPreviewEnabled]);

  const selectedItems = Object.values(outfitDraft).filter(
    (p): p is Product => p !== null
  );
  const harmony = scoreOutfitHarmony(selectedItems);
  const totalPrice = selectedItems.reduce((s, p) => s + p.price, 0);
  const totalMrp = selectedItems.reduce((s, p) => s + p.mrp, 0);
  const savings = totalMrp - totalPrice;

  const activeCategory =
    SLOTS.find((s) => s.key === activeSlot)?.category ?? "Tops";
  const slotProducts = catalog.filter((p) => p.category === activeCategory);

  const handleSaveOutfit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveError(null);
    if (selectedItems.length < 2) {
      setSaveError("Select at least 2 items to save an outfit.");
      return;
    }
    if (devPreviewEnabled) {
      setSaveError(
        "Dev Preview mode cannot persist outfits to PostgreSQL. Configure Supabase to save & share looks."
      );
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/outfits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          occasion,
          items: {
            topId: outfitDraft.top?.id ?? null,
            bottomId: outfitDraft.bottom?.id ?? null,
            footwearId: outfitDraft.footwear?.id ?? null,
            accessoryId: outfitDraft.accessory?.id ?? null,
          },
        }),
      });
      const data = await res.json();
      if (res.status === 401) {
        setSaveError("Please sign in to save outfits to your profile.");
        return;
      }
      if (!res.ok) {
        setSaveError(data.error || "Could not save outfit.");
        return;
      }
      setLastShareCode(data.outfit.shareCode);
      setSavedOutfits((prev) => [data.outfit, ...prev]);
      showToast(`Outfit saved! Share code: ${data.outfit.shareCode}`);
    } finally {
      setSaving(false);
    }
  };

  const handleCopyShareLink = async (code: string) => {
    const url = `${window.location.origin}/lookbook?outfit=${code}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      showToast("Shareable outfit link copied!");
    } catch {
      showToast(`Share URL: ${url}`);
    }
  };

  const handleAddOutfitToBag = () => {
    if (selectedItems.length === 0) {
      showToast("Select items in your outfit first.");
      return;
    }
    for (const item of selectedItems) {
      const size = item.sizes.includes("Free Size")
        ? "Free Size"
        : fitProfile?.recommendedSize &&
          item.sizes.includes(fitProfile.recommendedSize)
        ? fitProfile.recommendedSize
        : item.sizes[0] ?? "M";
      addToCart(item, size, {
        recommendedSize: fitProfile?.recommendedSize,
      });
    }
  };

  const handleLoadCommunityOutfit = (o: OutfitRecord) => {
    if (!o.items) return;
    setFullOutfitDraft({
      top: o.items.top,
      bottom: o.items.bottom,
      footwear: o.items.footwear,
      accessory: o.items.accessory,
    });
    setTitle(o.title);
    setOccasion(o.occasion);
    setLastShareCode(o.shareCode);
    showToast(`Loaded "${o.title}"`);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#282C3F]">
            Mix-and-Match Outfit Builder
          </h1>
          <p className="mt-1 text-sm text-[#535766]">
            Pair Top + Bottom + Footwear + Accessory, inspect compatibility, save
            to your profile, and share via URL.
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
            onClick={clearOutfitDraft}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4D5D9] px-3.5 py-2 text-xs font-bold text-[#535766] hover:bg-[#F5F5F6]"
          >
            <RotateCcw className="h-4 w-4" />
            Clear Canvas
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Interactive 4-Slot Outfit Canvas */}
        <section className="space-y-5 rounded-2xl border border-[#EAEAEC] bg-[#FAFAFB] p-5 lg:col-span-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#282C3F]">
              <Layers className="h-4 w-4 text-[#FF3F6C]" />
              Outfit Canvas ({selectedItems.length}/4)
            </span>
            <span className="rounded-full bg-[#E6F7F3] px-3 py-1 text-xs font-extrabold tabular-nums text-[#03A685]">
              {harmony.score}% · {harmony.verdict}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {SLOTS.map((slot) => {
              const item = outfitDraft[slot.key];
              const isSelected = activeSlot === slot.key;
              return (
                <div
                  key={slot.key}
                  onClick={() => setActiveSlot(slot.key)}
                  className={`cursor-pointer rounded-xl border p-3 transition ${
                    isSelected
                      ? "border-[#FF3F6C] bg-white shadow-sm ring-1 ring-[#FF3F6C]/30"
                      : "border-[#EAEAEC] bg-white hover:border-[#282C3F]/40"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#686B78]">
                      {slot.label}
                    </span>
                    {item && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setOutfitSlot(slot.key, null);
                        }}
                        className="text-[10px] font-bold text-[#FF3F6C] hover:underline"
                      >
                        Remove
                      </button>
                    )}
                  </div>

                  {item ? (
                    <div className="mt-2">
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
                    </div>
                  ) : (
                    <div className="mt-2 flex aspect-[3/4] flex-col items-center justify-center rounded-lg border border-dashed border-[#D4D5D9] bg-[#F5F5F6]/50 p-2 text-center">
                      <span className="text-xs font-bold text-[#535766]">
                        + Pick {slot.label}
                      </span>
                      <span className="text-[10px] text-[#686B78]">
                        Tap to browse
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {harmony.notes.length > 0 && (
            <div className="rounded-xl border border-[#EAEAEC] bg-white p-3.5 text-xs text-[#535766]">
              <p className="mb-1 font-extrabold text-[#282C3F]">
                Compatibility Breakdown
              </p>
              <ul className="list-disc pl-4 space-y-0.5">
                {harmony.notes.map((n, i) => (
                  <li key={i}>{n}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Price + Save & Share Form */}
          <div className="space-y-3 rounded-xl border border-[#EAEAEC] bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-[#686B78]">
                  Combined Outfit Price
                </p>
                <div className="flex items-baseline gap-2 tabular-nums">
                  <span className="text-xl font-extrabold text-[#282C3F]">
                    ₹{totalPrice.toLocaleString("en-IN")}
                  </span>
                  {savings > 0 && (
                    <span className="text-xs font-bold text-[#03A685]">
                      Save ₹{savings.toLocaleString("en-IN")}
                    </span>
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
              {saveError && (
                <div
                  role="alert"
                  className="flex items-start justify-between gap-2 rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] p-2.5 text-xs font-semibold text-[#991B1B]"
                >
                  <div className="flex items-start gap-2">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{saveError}</span>
                  </div>
                  {!user && !devPreviewEnabled && (
                    <button
                      type="button"
                      onClick={() => setAuthModalOpen(true)}
                      className="shrink-0 font-extrabold underline"
                    >
                      Sign In
                    </button>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor={titleInputId}
                    className="block text-[11px] font-bold uppercase text-[#535766]"
                  >
                    Outfit Title
                  </label>
                  <input
                    id={titleInputId}
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                    minLength={2}
                    className="mt-1 w-full rounded-lg border border-[#D4D5D9] px-3 py-2 text-xs font-semibold"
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
                    className="mt-1 w-full rounded-lg border border-[#D4D5D9] px-3 py-2 text-xs font-semibold"
                  >
                    <option value="Casual">Casual</option>
                    <option value="Ethnic">Ethnic</option>
                    <option value="Party">Party</option>
                    <option value="Office">Office</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#FF3F6C] py-2.5 text-xs font-extrabold uppercase tracking-wider text-white hover:bg-[#E62E5A] disabled:opacity-60"
              >
                <Bookmark className="h-4 w-4" />
                {saving ? "Saving..." : "Save Outfit to Profile"}
              </button>
            </form>

            {lastShareCode && (
              <div className="flex items-center justify-between rounded-lg border border-[#FFD1DC] bg-[#FFF5F7] px-3 py-2">
                <span className="text-xs font-bold text-[#282C3F]">
                  Share Code:{" "}
                  <code className="font-mono text-[#FF3F6C]">{lastShareCode}</code>
                </span>
                <button
                  type="button"
                  onClick={() => handleCopyShareLink(lastShareCode)}
                  className="inline-flex items-center gap-1 rounded bg-white px-2.5 py-1 text-xs font-extrabold text-[#FF3F6C] shadow-xs"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" /> Copy Link
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Right: Slot Product Picker */}
        <section className="space-y-4 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EAEAEC] pb-3">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#282C3F]">
              Choose {activeCategory}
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

          {slotProducts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#D4D5D9] p-10 text-center text-xs text-[#686B78]">
              No {activeCategory.toLowerCase()} loaded. Connect Supabase or enable
              Dev Preview on the homepage to browse pieces.
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
              {slotProducts.map((item) => {
                const isSelected = outfitDraft[activeSlot]?.id === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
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
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Saved Lookbooks Gallery */}
      {savedOutfits.length > 0 && (
        <section className="space-y-4 border-t border-[#EAEAEC] pt-6">
          <h2 className="text-lg font-extrabold text-[#282C3F]">
            Saved &amp; Public Lookbooks
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {savedOutfits.map((o) => (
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
                    ₹{o.totalPrice.toLocaleString("en-IN")}
                  </span>
                </div>

                <div className="grid grid-cols-4 gap-1.5">
                  {[
                    o.items?.top,
                    o.items?.bottom,
                    o.items?.footwear,
                    o.items?.accessory,
                  ]
                    .filter((x): x is Product => Boolean(x))
                    .map((p) => (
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
                    onClick={() => handleLoadCommunityOutfit(o)}
                    className="flex-1 rounded-lg bg-[#282C3F] py-2 text-[11px] font-extrabold text-white hover:bg-[#3E4152]"
                  >
                    Load Look
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopyShareLink(o.shareCode)}
                    aria-label={`Copy share link for ${o.title}`}
                    className="rounded-lg border border-[#D4D5D9] px-2.5 py-2 text-[#535766] hover:bg-[#F5F5F6]"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default function LookbookPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl p-8 text-sm font-bold text-[#686B78]">
          Loading Lookbook...
        </div>
      }
    >
      <LookbookContent />
    </Suspense>
  );
}
