"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Bookmark,
  Check,
  Copy,
  Layers,
  RotateCcw,
  ShoppingBag,
  Sparkles,
} from "lucide-react";
import { OutfitDraft, useStore } from "@/context/StoreContext";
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
    outfitDraft,
    setOutfitSlot,
    setFullOutfitDraft,
    clearOutfitDraft,
    addToCart,
    fitProfile,
    setStylistOpen,
    showToast,
  } = useStore();

  const [catalog, setCatalog] = useState<Product[]>([]);
  const [savedOutfits, setSavedOutfits] = useState<OutfitRecord[]>([]);
  const [activeSlot, setActiveSlot] = useState<keyof OutfitDraft>("top");
  const [title, setTitle] = useState("My Custom Lookbook");
  const [creatorName, setCreatorName] = useState("Aarav S.");
  const [occasion, setOccasion] = useState<Occasion>("Casual");
  const [saving, setSaving] = useState(false);
  const [lastShareCode, setLastShareCode] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([fetch("/api/products"), fetch("/api/outfits")])
      .then(async ([prodRes, outRes]) => {
        const prodData = await prodRes.json();
        const outData = await outRes.json();
        if (active) {
          setCatalog(prodData.products ?? []);
          setSavedOutfits(outData.outfits ?? []);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!outfitParam) return;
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
  }, [outfitParam]);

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
    if (selectedItems.length < 2) {
      showToast("Pick at least 2 items before saving an outfit.");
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
      if (!res.ok) {
        showToast(data.error || "Could not save outfit");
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
        : item.sizes[0];
      addToCart(item, size, {
        recommendedSize: fitProfile?.recommendedSize,
      });
    }
  };

  const handleLoadCommunityOutfit = async (o: OutfitRecord) => {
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
    await fetch(`/api/outfits/${o.shareCode}`, { method: "POST" });
    setSavedOutfits((prev) =>
      prev.map((item) =>
        item.id === o.id ? { ...item, savesCount: item.savesCount + 1 } : item
      )
    );
    showToast(`Loaded "${o.title}" (+1 save)`);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#282C3F]">
            Mix-and-Match Outfit Builder
          </h1>
          <p className="text-sm text-[#535766]">
            Pair Top + Bottom + Footwear + Accessory, check style harmony, save to
            profile, and share your look.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setStylistOpen(true)}
            className="flex items-center gap-1.5 rounded-lg border border-[#FF3F6C] bg-[#FFF0F4] px-3.5 py-2 text-xs font-extrabold text-[#FF3F6C]"
          >
            <Sparkles className="h-4 w-4" />
            Auto-Style with AI
          </button>
          <button
            type="button"
            onClick={clearOutfitDraft}
            className="flex items-center gap-1.5 rounded-lg border border-[#D4D5D9] px-3.5 py-2 text-xs font-bold text-[#535766] hover:bg-[#F5F5F6]"
          >
            <RotateCcw className="h-4 w-4" />
            Clear Canvas
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Interactive 4-Slot Outfit Canvas */}
        <section className="space-y-5 rounded-2xl border border-[#EAEAEC] bg-[#FAFAFB] p-5 lg:col-span-5">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#282C3F]">
              <Layers className="h-4 w-4 text-[#FF3F6C]" />
              Outfit Canvas ({selectedItems.length}/4)
            </span>
            <span className="rounded-full bg-[#E6F7F3] px-3 py-1 text-xs font-extrabold text-[#03A685]">
              {harmony.score}% {harmony.verdict}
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
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#7E818C]">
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
                        className="h-24 w-full rounded-lg object-cover bg-[#F5F5F6]"
                      />
                      <p className="mt-1.5 truncate text-xs font-extrabold text-[#282C3F]">
                        {item.brand}
                      </p>
                      <p className="truncate text-[11px] text-[#535766]">
                        {item.name}
                      </p>
                      <p className="mt-0.5 text-xs font-extrabold text-[#282C3F]">
                        ₹{item.price.toLocaleString("en-IN")}
                      </p>
                    </div>
                  ) : (
                    <div className="mt-2 flex h-32 flex-col items-center justify-center rounded-lg border border-dashed border-[#D4D5D9] bg-[#F5F5F6]/50 text-center">
                      <span className="text-xs font-bold text-[#535766]">
                        + Pick {slot.label}
                      </span>
                      <span className="text-[10px] text-[#94969F]">
                        Click to browse
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {harmony.notes.length > 0 && (
            <div className="rounded-xl bg-white p-3 text-xs text-[#535766] border border-[#EAEAEC]">
              <p className="font-extrabold text-[#282C3F] mb-1">
                Stylist Harmony Notes
              </p>
              <ul className="list-disc pl-4 space-y-0.5">
                {harmony.notes.map((n, i) => (
                  <li key={i}>{n}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Price + Save & Share Form */}
          <div className="rounded-xl bg-white p-4 border border-[#EAEAEC] space-y-3">
            <div className="flex items-baseline justify-between">
              <div>
                <p className="text-xs font-bold text-[#7E818C]">
                  Combined Outfit Price
                </p>
                <div className="flex items-baseline gap-2">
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
                className="flex items-center gap-1.5 rounded-lg bg-[#282C3F] px-3.5 py-2.5 text-xs font-extrabold uppercase text-white hover:bg-[#3E4152]"
              >
                <ShoppingBag className="h-3.5 w-3.5" />
                Add Look to Bag
              </button>
            </div>

            <form onSubmit={handleSaveOutfit} className="space-y-2.5 border-t border-[#EAEAEC] pt-3">
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Outfit Title"
                  required
                  className="rounded-lg border border-[#D4D5D9] px-3 py-2 text-xs font-semibold"
                />
                <select
                  value={occasion}
                  onChange={(e) => setOccasion(e.target.value as Occasion)}
                  className="rounded-lg border border-[#D4D5D9] px-3 py-2 text-xs font-semibold"
                >
                  <option value="Casual">Casual</option>
                  <option value="Ethnic">Ethnic</option>
                  <option value="Party">Party</option>
                  <option value="Office">Office</option>
                </select>
              </div>
              <input
                type="text"
                value={creatorName}
                onChange={(e) => setCreatorName(e.target.value)}
                placeholder="Your Name"
                required
                className="w-full rounded-lg border border-[#D4D5D9] px-3 py-2 text-xs font-semibold"
              />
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
              <div className="flex items-center justify-between rounded-lg bg-[#FFF5F7] px-3 py-2 border border-[#FFD1DC]">
                <span className="text-xs font-bold text-[#282C3F]">
                  Share Code:{" "}
                  <code className="font-mono text-[#FF3F6C]">{lastShareCode}</code>
                </span>
                <button
                  type="button"
                  onClick={() => handleCopyShareLink(lastShareCode)}
                  className="flex items-center gap-1 rounded bg-white px-2.5 py-1 text-xs font-extrabold text-[#FF3F6C] shadow-xs"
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
        <section className="lg:col-span-7 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EAEAEC] pb-3">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#282C3F]">
              Choose {activeCategory}
            </h2>
            <div className="flex gap-1.5">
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

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
            {slotProducts.map((item) => {
              const isSelected = outfitDraft[activeSlot]?.id === item.id;
              return (
                <div
                  key={item.id}
                  onClick={() => setOutfitSlot(activeSlot, item)}
                  className={`cursor-pointer rounded-xl border p-3 transition ${
                    isSelected
                      ? "border-[#FF3F6C] bg-[#FFF5F7] shadow-sm"
                      : "border-[#EAEAEC] bg-white hover:border-[#282C3F]/40"
                  }`}
                >
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    className="h-32 w-full rounded-lg object-cover bg-[#F5F5F6]"
                  />
                  <div className="mt-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-extrabold uppercase text-[#7E818C]">
                        {item.brand}
                      </span>
                      <span className="rounded bg-[#F5F5F6] px-1.5 py-0.5 text-[10px] font-bold text-[#535766]">
                        {item.occasion}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-xs font-bold text-[#282C3F]">
                      {item.name}
                    </p>
                    <p className="mt-1 text-xs font-extrabold text-[#282C3F]">
                      ₹{item.price.toLocaleString("en-IN")}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Saved Lookbooks Gallery */}
      <section className="space-y-4 border-t border-[#EAEAEC] pt-6">
        <h2 className="text-lg font-extrabold text-[#282C3F]">
          Saved Lookbooks &amp; Trending Community Outfits
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {savedOutfits.map((o) => (
            <div
              key={o.id}
              className="rounded-xl border border-[#EAEAEC] bg-white p-4 space-y-3 hover:shadow-md transition"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="rounded bg-[#FFF0F4] px-2 py-0.5 text-[10px] font-extrabold uppercase text-[#FF3F6C]">
                    {o.occasion}
                  </span>
                  <h3 className="mt-1 text-sm font-extrabold text-[#282C3F]">
                    {o.title}
                  </h3>
                  <p className="text-[11px] text-[#7E818C]">
                    {o.occasion} · {o.savesCount} saves
                  </p>
                </div>
                <span className="text-sm font-extrabold text-[#282C3F]">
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
                      className="h-14 w-full rounded object-cover bg-[#F5F5F6]"
                    />
                  ))}
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => handleLoadCommunityOutfit(o)}
                  className="flex-1 rounded-lg bg-[#282C3F] py-2 text-[11px] font-extrabold text-white hover:bg-[#3E4152]"
                >
                  Remix Look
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
    </div>
  );
}

export default function LookbookPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl p-8 text-sm font-bold text-[#7E818C]">
          Loading Outfit Builder...
        </div>
      }
    >
      <LookbookContent />
    </Suspense>
  );
}
