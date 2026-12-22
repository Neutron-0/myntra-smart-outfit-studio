"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Filter,
  Layers,
  Ruler,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from "lucide-react";
import { ProductCard } from "@/components/ProductCard";
import { ProductDetailModal } from "@/components/ProductDetailModal";
import { useStore } from "@/context/StoreContext";
import type { Category, Occasion, Product } from "@/lib/types";

const CATEGORIES: Array<"All" | Category> = [
  "All",
  "Tops",
  "Bottoms",
  "Footwear",
  "Accessories",
];
const OCCASIONS: Array<"All" | Occasion> = [
  "All",
  "Casual",
  "Ethnic",
  "Party",
  "Office",
];
const SIZES = ["All", "S", "M", "L", "XL", "Free Size"];

export default function CatalogPage() {
  const {
    fitProfile,
    setFitModalOpen,
    setStylistOpen,
    outfitDraft,
  } = useStore();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  const [category, setCategory] = useState<"All" | Category>("All");
  const [occasion, setOccasion] = useState<"All" | Occasion>("All");
  const [size, setSize] = useState("All");
  const [minPrice, setMinPrice] = useState(0);
  const [maxPrice, setMaxPrice] = useState(6000);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("recommended");

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (category !== "All") params.set("category", category);
        if (occasion !== "All") params.set("occasion", occasion);
        if (size !== "All") params.set("size", size);
        if (minPrice > 0) params.set("minPrice", String(minPrice));
        if (maxPrice < 6000) params.set("maxPrice", String(maxPrice));
        if (search.trim()) params.set("q", search.trim());
        if (sort) params.set("sort", sort);

        const res = await fetch(`/api/products?${params.toString()}`, {
          signal: controller.signal,
        });
        const data = await res.json();
        setProducts(data.products ?? []);
      } catch {
        // ignore abort
      } finally {
        setLoading(false);
      }
    }, 150);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [category, occasion, size, minPrice, maxPrice, search, sort]);

  const outfitCount = Object.values(outfitDraft).filter(Boolean).length;
  const outfitTotal = Object.values(outfitDraft).reduce(
    (sum, p) => sum + (p ? p.price : 0),
    0
  );

  const resetFilters = () => {
    setCategory("All");
    setOccasion("All");
    setSize("All");
    setMinPrice(0);
    setMaxPrice(6000);
    setSearch("");
    setSort("recommended");
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 space-y-6">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#282C3F] via-[#35394F] to-[#4A2545] p-6 sm:p-8 text-white shadow-lg">
        <div className="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#FFD1DC]">
              <Sparkles className="h-3.5 w-3.5" />
              Myntra Smart Lookbook &amp; Fit Confidence
            </span>
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
              Style Complete Outfits. Buy Your Exact Fit First Time.
            </h1>
            <p className="text-sm text-white/80">
              Mix-and-match Tops, Bottoms, Footwear &amp; Accessories, unlock
              personalized Fit Confidence % scores, and shop with zero sizing guesswork.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setFitModalOpen(true)}
              className="flex items-center gap-2 rounded-xl bg-[#03A685] px-4 py-3 text-xs font-extrabold uppercase tracking-wider text-white shadow hover:bg-[#028D71]"
            >
              <Ruler className="h-4 w-4" />
              {fitProfile
                ? `Fit Profile: ${fitProfile.recommendedSize} (${fitProfile.preferredFit})`
                : "Check My Size Confidence"}
            </button>

            <button
              type="button"
              onClick={() => setStylistOpen(true)}
              className="flex items-center gap-2 rounded-xl bg-[#FF3F6C] px-4 py-3 text-xs font-extrabold uppercase tracking-wider text-white shadow hover:bg-[#E62E5A]"
            >
              <Sparkles className="h-4 w-4" />
              Ask AI Stylist
            </button>
          </div>
        </div>
      </section>

      {/* Search & Quick Occasion Pills */}
      <section className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="relative flex-1 max-w-xl">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94969F]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search kurtas, linen shirts, sneakers, brands, colors..."
            className="w-full rounded-xl border border-[#D4D5D9] bg-[#F5F5F6] py-2.5 pl-10 pr-9 text-sm text-[#282C3F] focus:border-[#FF3F6C] focus:bg-white focus:outline-none"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#7E818C] hover:text-[#282C3F]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-[#7E818C]">
            Occasion:
          </span>
          {OCCASIONS.map((occ) => (
            <button
              key={occ}
              type="button"
              onClick={() => setOccasion(occ)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                occasion === occ
                  ? "bg-[#282C3F] text-white"
                  : "border border-[#EAEAEC] bg-white text-[#535766] hover:border-[#282C3F]"
              }`}
            >
              {occ}
            </button>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Smart Filters Sidebar */}
        <aside className="space-y-5 rounded-2xl border border-[#EAEAEC] bg-[#FAFAFB] p-5 lg:col-span-3 h-fit">
          <div className="flex items-center justify-between border-b border-[#EAEAEC] pb-3">
            <span className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#282C3F]">
              <SlidersHorizontal className="h-4 w-4 text-[#FF3F6C]" />
              Smart Filters
            </span>
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-bold text-[#FF3F6C] hover:underline"
            >
              Reset
            </button>
          </div>

          {/* Category */}
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wide text-[#535766]">
              Category
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5 lg:flex-col">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`rounded-lg px-3 py-1.5 text-left text-xs font-bold transition ${
                    category === cat
                      ? "bg-[#FFF0F4] text-[#FF3F6C]"
                      : "text-[#282C3F] hover:bg-white"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Budget Range */}
          <div>
            <div className="flex items-center justify-between">
              <p className="text-xs font-extrabold uppercase tracking-wide text-[#535766]">
                Budget Range
              </p>
              <span className="text-xs font-extrabold text-[#FF3F6C]">
                {minPrice === 0 && maxPrice >= 6000
                  ? "All Prices"
                  : `₹${minPrice.toLocaleString("en-IN")}–₹${maxPrice >= 6000 ? "6,000+" : maxPrice.toLocaleString("en-IN")}`}
              </span>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-1.5">
              {[
                { label: "All", min: 0, max: 6000 },
                { label: "Under ₹1,500", min: 0, max: 1500 },
                { label: "₹1.5k–₹3k", min: 1500, max: 3000 },
                { label: "₹3,000+", min: 3000, max: 6000 },
              ].map((preset) => {
                const active = minPrice === preset.min && maxPrice === preset.max;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setMinPrice(preset.min);
                      setMaxPrice(preset.max);
                    }}
                    className={`rounded-md border px-2 py-1 text-[11px] font-bold transition ${
                      active
                        ? "border-[#FF3F6C] bg-[#FFF0F4] text-[#FF3F6C]"
                        : "border-[#D4D5D9] bg-white text-[#282C3F]"
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
            <input
              type="range"
              min={800}
              max={6000}
              step={200}
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="mt-2 w-full accent-[#FF3F6C]"
            />
            <div className="mt-1 flex justify-between text-[10px] text-[#7E818C]">
              <span>₹800</span>
              <span>₹3,000</span>
              <span>₹6,000+</span>
            </div>
          </div>

          {/* Size Availability */}
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wide text-[#535766]">
              Size Availability
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {SIZES.map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setSize(sz)}
                  className={`rounded-md border px-2.5 py-1 text-xs font-bold transition ${
                    size === sz
                      ? "border-[#FF3F6C] bg-[#FFF0F4] text-[#FF3F6C]"
                      : "border-[#D4D5D9] bg-white text-[#282C3F]"
                  }`}
                >
                  {sz}
                </button>
              ))}
            </div>
          </div>

          {/* Sort */}
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wide text-[#535766]">
              Sort By
            </p>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="mt-2 w-full rounded-lg border border-[#D4D5D9] bg-white px-3 py-2 text-xs font-bold text-[#282C3F]"
            >
              <option value="recommended">Recommended</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="rating">Customer Rating</option>
            </select>
          </div>
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-9 space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-[#535766]">
              Showing{" "}
              <span className="font-extrabold text-[#282C3F]">
                {products.length}
              </span>{" "}
              styles
            </p>
            {outfitCount > 0 && (
              <Link
                href="/lookbook"
                className="inline-flex items-center gap-2 rounded-full bg-[#282C3F] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#3E4152]"
              >
                <Layers className="h-3.5 w-3.5 text-[#FF3F6C]" />
                <span>
                  {outfitCount}/4 in Lookbook (₹
                  {outfitTotal.toLocaleString("en-IN")})
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>

          {loading ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="h-80 animate-pulse rounded-xl border border-[#EAEAEC] bg-[#F5F5F6]"
                />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#D4D5D9] p-12 text-center">
              <Filter className="mx-auto h-10 w-10 text-[#94969F]" />
              <h3 className="mt-3 text-base font-extrabold text-[#282C3F]">
                No matching styles found
              </h3>
              <p className="mt-1 text-xs text-[#7E818C]">
                Try widening your budget range or clearing a filter.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-4 rounded-lg bg-[#FF3F6C] px-4 py-2 text-xs font-bold text-white"
              >
                Clear All Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {products.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onSelect={setSelectedProduct}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      <ProductDetailModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
      />
    </div>
  );
}
