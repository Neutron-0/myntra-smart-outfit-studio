"use client";

import React, { Suspense, useEffect, useId, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  Database,
  Filter,
  Layers,
  Ruler,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from "lucide-react";
import { NativeDialog } from "@/components/NativeDialog";
import { ProductCard } from "@/components/ProductCard";
import { ProductDetailModal } from "@/components/ProductDetailModal";
import { useStore } from "@/context/StoreContext";
import { DEV_PREVIEW_CATALOGUE } from "@/lib/dev-preview-catalogue";
import type {
  Category,
  GarmentFit,
  Occasion,
  Product,
} from "@/lib/types";

const DEPARTMENTS: Array<"All" | "Men" | "Women" | "Unisex"> = [
  "All",
  "Men",
  "Women",
  "Unisex",
];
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
const FITS: Array<"All" | GarmentFit> = ["All", "Slim", "Regular", "Relaxed"];
const SIZES = ["All", "S", "M", "L", "XL", "Free Size"];

function CatalogContent() {
  const searchParams = useSearchParams();
  const urlCategory = searchParams.get("category") as Category | null;
  const urlQuery = searchParams.get("q") ?? "";

  const {
    fitProfile,
    setFitModalOpen,
    setStylistOpen,
    outfitDraft,
    recentlyViewedIds,
    recordProductView,
    devPreviewEnabled,
    setDevPreviewEnabled,
  } = useStore();

  const searchInputId = useId();
  const sortSelectId = useId();
  const brandSelectId = useId();
  const mobileFilterTitleId = useId();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [backendError, setBackendError] = useState<string | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isMobileFilterOpen, setMobileFilterOpen] = useState(false);

  const [department, setDepartment] = useState<"All" | "Men" | "Women" | "Unisex">("All");
  const [category, setCategory] = useState<"All" | Category>(
    urlCategory && CATEGORIES.includes(urlCategory) ? urlCategory : "All"
  );
  const [occasion, setOccasion] = useState<"All" | Occasion>("All");
  const [garmentFit, setGarmentFit] = useState<"All" | GarmentFit>("All");
  const [brand, setBrand] = useState("All");
  const [size, setSize] = useState("All");
  const [minPrice, setMinPrice] = useState(0);
  const [maxPrice, setMaxPrice] = useState(6000);
  const [search, setSearch] = useState(urlQuery);
  const [sort, setSort] = useState("recommended");

  useEffect(() => {
    if (urlCategory && CATEGORIES.includes(urlCategory)) {
      queueMicrotask(() => setCategory(urlCategory));
    } else if (!urlCategory) {
      queueMicrotask(() => setCategory("All"));
    }
  }, [urlCategory]);

  useEffect(() => {
    queueMicrotask(() => setSearch(urlQuery));
  }, [urlQuery]);

  useEffect(() => {
    if (devPreviewEnabled) {
      queueMicrotask(() => {
        let items = [...DEV_PREVIEW_CATALOGUE];
        if (department !== "All") {
          items = items.filter((p) => p.department === department);
        }
        if (category !== "All") items = items.filter((p) => p.category === category);
        if (occasion !== "All") items = items.filter((p) => p.occasion === occasion);
        if (garmentFit !== "All") {
          items = items.filter((p) => p.garmentFit === garmentFit);
        }
        if (brand !== "All") items = items.filter((p) => p.brand === brand);
        if (size !== "All") {
          items = items.filter((p) =>
            p.sizes.includes(size as Product["sizes"][number])
          );
        }
        if (minPrice > 0) items = items.filter((p) => p.price >= minPrice);
        if (maxPrice < 6000) items = items.filter((p) => p.price <= maxPrice);
        if (search.trim()) {
          const q = search.trim().toLowerCase();
          items = items.filter(
            (p) =>
              p.name.toLowerCase().includes(q) ||
              p.brand.toLowerCase().includes(q) ||
              p.productType.toLowerCase().includes(q) ||
              p.color.toLowerCase().includes(q) ||
              p.fabric.toLowerCase().includes(q) ||
              p.tags.some((t) => t.toLowerCase().includes(q))
          );
        }
        if (sort === "price_asc") items.sort((a, b) => a.price - b.price);
        if (sort === "price_desc") items.sort((a, b) => b.price - a.price);
        if (sort === "name_asc") items.sort((a, b) => a.name.localeCompare(b.name));
        setProducts(items);
        setBackendError(null);
        setLoading(false);
      });
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      setBackendError(null);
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
        if (!res.ok) {
          setBackendError(data.error || "Catalogue service unavailable.");
          setProducts([]);
          return;
        }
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
  }, [
    department,
    category,
    occasion,
    garmentFit,
    brand,
    size,
    minPrice,
    maxPrice,
    search,
    sort,
    devPreviewEnabled,
  ]);

  const availableBrands = useMemo(() => {
    const source = devPreviewEnabled ? DEV_PREVIEW_CATALOGUE : products;
    return ["All", ...Array.from(new Set(source.map((p) => p.brand))).sort()];
  }, [devPreviewEnabled, products]);

  const recentlyViewedProducts = useMemo(() => {
    const pool = devPreviewEnabled ? DEV_PREVIEW_CATALOGUE : products;
    const byId = new Map(pool.map((p) => [p.id, p]));
    return recentlyViewedIds
      .map((id) => byId.get(id))
      .filter((p): p is Product => Boolean(p));
  }, [recentlyViewedIds, devPreviewEnabled, products]);

  const outfitCount = Object.values(outfitDraft).filter(Boolean).length;
  const outfitTotal = Object.values(outfitDraft).reduce(
    (sum, p) => sum + (p ? p.price : 0),
    0
  );

  const resetFilters = () => {
    setDepartment("All");
    setCategory("All");
    setOccasion("All");
    setGarmentFit("All");
    setBrand("All");
    setSize("All");
    setMinPrice(0);
    setMaxPrice(6000);
    setSearch("");
    setSort("recommended");
  };

  const handleSelectProduct = (product: Product) => {
    recordProductView(product.id);
    setSelectedProduct(product);
  };

  const renderFilterControls = () => (
    <div className="space-y-5">
      <div className="flex items-center justify-between border-b border-[#EAEAEC] pb-3">
        <span className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#282C3F]">
          <SlidersHorizontal className="h-4 w-4 text-[#FF3F6C]" />
          Filters
        </span>
        <button
          type="button"
          onClick={resetFilters}
          className="text-xs font-bold text-[#FF3F6C] hover:underline"
        >
          Clear All
        </button>
      </div>

      {/* Department */}
      <fieldset>
        <legend className="text-xs font-extrabold uppercase tracking-wide text-[#535766]">
          Department
        </legend>
        <div className="mt-2 grid grid-cols-3 gap-1.5">
          {DEPARTMENTS.map((dept) => (
            <button
              key={dept}
              type="button"
              onClick={() => setDepartment(dept)}
              className={`rounded-md border py-1.5 text-xs font-bold transition ${
                department === dept
                  ? "border-[#FF3F6C] bg-[#FFF0F4] text-[#FF3F6C]"
                  : "border-[#D4D5D9] bg-white text-[#282C3F]"
              }`}
            >
              {dept}
            </button>
          ))}
        </div>
      </fieldset>

      {/* Category */}
      <fieldset>
        <legend className="text-xs font-extrabold uppercase tracking-wide text-[#535766]">
          Category
        </legend>
        <div className="mt-2 flex flex-wrap gap-1.5 lg:flex-col">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-lg px-3 py-1.5 text-left text-xs font-bold transition ${
                category === cat
                  ? "bg-[#FFF0F4] text-[#FF3F6C]"
                  : "text-[#282C3F] hover:bg-[#F5F5F6]"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </fieldset>

      {/* Garment Fit */}
      <fieldset>
        <legend className="text-xs font-extrabold uppercase tracking-wide text-[#535766]">
          Garment Cut
        </legend>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {FITS.map((fit) => (
            <button
              key={fit}
              type="button"
              onClick={() => setGarmentFit(fit)}
              className={`rounded-md border px-2.5 py-1 text-xs font-bold transition ${
                garmentFit === fit
                  ? "border-[#FF3F6C] bg-[#FFF0F4] text-[#FF3F6C]"
                  : "border-[#D4D5D9] bg-white text-[#282C3F]"
              }`}
            >
              {fit}
            </button>
          ))}
        </div>
      </fieldset>

      {/* Budget Range */}
      <div>
        <div className="flex items-center justify-between">
          <span className="text-xs font-extrabold uppercase tracking-wide text-[#535766]">
            Budget Range
          </span>
          <span className="text-xs font-extrabold tabular-nums text-[#FF3F6C]">
            {minPrice === 0 && maxPrice >= 6000
              ? "All Prices"
              : `₹${minPrice.toLocaleString("en-IN")}–₹${
                  maxPrice >= 6000 ? "6,000+" : maxPrice.toLocaleString("en-IN")
                }`}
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
                className={`rounded-md border px-2 py-1.5 text-[11px] font-bold transition ${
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
        <label htmlFor="budget-max-range" className="sr-only">
          Maximum budget
        </label>
        <input
          id="budget-max-range"
          type="range"
          min={800}
          max={6000}
          step={200}
          value={maxPrice}
          onChange={(e) => setMaxPrice(Number(e.target.value))}
          className="mt-2 w-full accent-[#FF3F6C]"
        />
      </div>

      {/* Size Availability */}
      <fieldset>
        <legend className="text-xs font-extrabold uppercase tracking-wide text-[#535766]">
          Size Availability
        </legend>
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
      </fieldset>

      {/* Brand */}
      <div>
        <label
          htmlFor={brandSelectId}
          className="block text-xs font-extrabold uppercase tracking-wide text-[#535766]"
        >
          Brand
        </label>
        <select
          id={brandSelectId}
          value={brand}
          onChange={(e) => setBrand(e.target.value)}
          className="mt-2 w-full rounded-lg border border-[#D4D5D9] bg-white px-3 py-2 text-xs font-bold text-[#282C3F]"
        >
          {availableBrands.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>
      </div>

      {/* Sort */}
      <div>
        <label
          htmlFor={sortSelectId}
          className="block text-xs font-extrabold uppercase tracking-wide text-[#535766]"
        >
          Sort By
        </label>
        <select
          id={sortSelectId}
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          className="mt-2 w-full rounded-lg border border-[#D4D5D9] bg-white px-3 py-2 text-xs font-bold text-[#282C3F]"
        >
          <option value="recommended">Featured</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
          <option value="name_asc">Name: A to Z</option>
        </select>
      </div>
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 space-y-6">
      {/* Editorial Fashion Banner */}
      <section className="rounded-2xl border border-[#EAEAEC] bg-[#FAFAFB] p-5 sm:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl space-y-2.5">
            <h1 className="text-2xl font-extrabold tracking-tight text-[#282C3F] sm:text-3xl">
              Build Complete Looks. Buy Your Exact Fit First Time.
            </h1>
            <p className="text-sm text-[#535766] leading-relaxed">
              Explore Men &amp; Women fashion across Casual, Ethnic, Party, and
              Office occasions. Pair outfits with explainable compatibility and
              evidence-weighted size guidance.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setFitModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-[#03A685] px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-white hover:bg-[#028D71]"
            >
              <Ruler className="h-4 w-4" />
              {fitProfile
                ? `Fit Profile: ${fitProfile.recommendedSize} (${fitProfile.preferredFit})`
                : "Set Fit Profile"}
            </button>

            <Link
              href="/lookbook"
              className="inline-flex items-center gap-2 rounded-lg border border-[#282C3F] bg-white px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-[#282C3F] hover:bg-[#F5F5F6]"
            >
              <Layers className="h-4 w-4 text-[#FF3F6C]" />
              Open Lookbook
            </Link>

            <button
              type="button"
              onClick={() => setStylistOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-[#FF3F6C] px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-white hover:bg-[#E62E5A]"
            >
              <Sparkles className="h-4 w-4" />
              Look Recommender
            </button>
          </div>
        </div>

        {/* Shop by Department & Category */}
        <div className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {[
            { label: "Men's Edit (12)", dept: "Men" as const, cat: "All" as const },
            { label: "Women's Edit (10)", dept: "Women" as const, cat: "All" as const },
            { label: "Footwear (4)", dept: "All" as const, cat: "Footwear" as const },
            { label: "Accessories (3)", dept: "All" as const, cat: "Accessories" as const },
          ].map((tile) => {
            const active = department === tile.dept && category === tile.cat;
            return (
              <button
                key={tile.label}
                type="button"
                onClick={() => {
                  setDepartment(tile.dept);
                  setCategory(tile.cat);
                }}
                className={`flex items-center justify-between rounded-xl border px-4 py-3 text-left text-xs font-extrabold transition ${
                  active
                    ? "border-[#FF3F6C] bg-[#FFF0F4] text-[#FF3F6C]"
                    : "border-[#EAEAEC] bg-white text-[#282C3F] hover:border-[#282C3F]/30"
                }`}
              >
                <span>{tile.label}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            );
          })}
        </div>
      </section>

      {/* Honest Catalogue Provenance Banner */}
      {devPreviewEnabled && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#EAEAEC] bg-[#FAFAFB] px-4 py-2.5 text-xs text-[#535766]">
          <span>
            <strong className="text-[#282C3F]">
              Demonstration Catalogue (Independently Sourced):
            </strong>{" "}
            {DEV_PREVIEW_CATALOGUE.length} curated Men, Women &amp; Unisex demo
            items using editorial Unsplash fashion photography (snapshot
            2026-12-22). Not live Myntra inventory or verified SKU stock.
          </span>
        </div>
      )}

      {/* Search + Mobile Filter Trigger + Occasion Chips */}
      <section className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-1 max-w-xl gap-2">
          <div className="relative flex-1">
            <label htmlFor={searchInputId} className="sr-only">
              Search products
            </label>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#686B78]"
              aria-hidden="true"
            />
            <input
              id={searchInputId}
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search kurtas, blazers, skirts, heels, sneakers..."
              className="w-full rounded-lg border border-[#D4D5D9] bg-[#F5F5F6] py-2 pl-9 pr-8 text-sm text-[#282C3F] focus:bg-white"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#686B78] hover:text-[#282C3F]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileFilterOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4D5D9] bg-white px-3 py-2 text-xs font-bold text-[#282C3F] lg:hidden"
          >
            <Filter className="h-3.5 w-3.5 text-[#FF3F6C]" />
            Filters
          </button>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0">
          <span className="shrink-0 text-xs font-bold uppercase tracking-wider text-[#686B78]">
            Occasion:
          </span>
          {OCCASIONS.map((occ) => (
            <button
              key={occ}
              type="button"
              onClick={() => setOccasion(occ)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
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
        {/* Desktop Sidebar Filters */}
        <aside className="hidden h-fit rounded-2xl border border-[#EAEAEC] bg-[#FAFAFB] p-5 lg:col-span-3 lg:block">
          {renderFilterControls()}
        </aside>

        {/* Product Grid */}
        <div className="space-y-4 lg:col-span-9">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold tabular-nums text-[#535766]">
              {loading
                ? "Loading catalogue..."
                : `Showing ${products.length} ${
                    products.length === 1 ? "item" : "items"
                  }`}
            </p>
            {outfitCount > 0 && (
              <Link
                href="/lookbook"
                className="inline-flex items-center gap-2 rounded-full bg-[#282C3F] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#3E4152]"
              >
                <Layers className="h-3.5 w-3.5 text-[#FF3F6C]" />
                <span className="tabular-nums">
                  {outfitCount}/4 in Lookbook (₹
                  {outfitTotal.toLocaleString("en-IN")})
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>

          {loading ? (
            <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="aspect-[3/4] animate-pulse rounded-xl border border-[#EAEAEC] bg-[#F5F5F6]"
                />
              ))}
            </div>
          ) : backendError ? (
            <div className="space-y-4 rounded-2xl border border-[#EAEAEC] bg-[#FAFAFB] p-8 text-center">
              <Database className="mx-auto h-10 w-10 text-[#686B78]" />
              <div className="mx-auto max-w-lg space-y-1.5">
                <h2 className="text-base font-extrabold text-[#282C3F]">
                  Live PostgreSQL Catalogue Not Connected
                </h2>
                <p className="text-xs leading-relaxed text-[#535766]">
                  {backendError}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDevPreviewEnabled(true)}
                className="rounded-lg bg-[#FF3F6C] px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-white hover:bg-[#E62E5A]"
              >
                Load Demonstration Catalogue
              </button>
            </div>
          ) : products.length === 0 ? (
            <div className="space-y-3 rounded-2xl border border-dashed border-[#D4D5D9] p-12 text-center">
              <AlertCircle className="mx-auto h-9 w-9 text-[#686B78]" />
              <h2 className="text-base font-extrabold text-[#282C3F]">
                No matching products found
              </h2>
              <p className="text-xs text-[#686B78]">
                Try clearing a filter or broadening your budget range.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="rounded-lg bg-[#FF3F6C] px-4 py-2 text-xs font-bold text-white"
              >
                Clear All Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3">
              {products.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onSelect={handleSelectProduct}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recently Viewed Products */}
      {recentlyViewedProducts.length > 0 && (
        <section className="space-y-3 border-t border-[#EAEAEC] pt-6">
          <h2 className="text-base font-extrabold text-[#282C3F]">
            Recently Viewed
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-6">
            {recentlyViewedProducts.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectProduct(item)}
                className="rounded-xl border border-[#EAEAEC] bg-white p-2 text-left transition hover:shadow-sm"
              >
                <img
                  src={item.imageUrl}
                  alt={item.name}
                  loading="lazy"
                  className="aspect-[3/4] w-full rounded-lg bg-[#F5F5F6] object-cover"
                />
                <p className="mt-1.5 truncate text-[10px] font-extrabold uppercase text-[#686B78]">
                  {item.brand}
                </p>
                <p className="truncate text-xs font-bold text-[#282C3F]">
                  {item.name}
                </p>
                <p className="text-xs font-extrabold tabular-nums text-[#282C3F]">
                  ₹{item.price.toLocaleString("en-IN")}
                </p>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Mobile Filter Drawer */}
      <NativeDialog
        open={isMobileFilterOpen}
        onClose={() => setMobileFilterOpen(false)}
        ariaLabelledBy={mobileFilterTitleId}
        variant="drawer-left"
        className="h-full w-full max-w-xs"
      >
        <div className="flex h-full flex-col bg-white p-5 shadow-2xl">
          <div className="flex items-center justify-between pb-3">
            <h2
              id={mobileFilterTitleId}
              className="text-sm font-extrabold text-[#282C3F]"
            >
              Filter Products
            </h2>
            <button
              type="button"
              onClick={() => setMobileFilterOpen(false)}
              aria-label="Close filters"
              className="rounded-lg p-1 text-[#535766]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto">{renderFilterControls()}</div>
          <button
            type="button"
            onClick={() => setMobileFilterOpen(false)}
            className="mt-4 w-full rounded-lg bg-[#FF3F6C] py-2.5 text-xs font-extrabold uppercase text-white"
          >
            Apply Filters
          </button>
        </div>
      </NativeDialog>

      <ProductDetailModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
      />
    </div>
  );
}

export default function CatalogPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl p-8 text-sm font-bold text-[#686B78]">
          Loading storefront...
        </div>
      }
    >
      <CatalogContent />
    </Suspense>
  );
}
