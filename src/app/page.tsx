"use client";

import React, { Suspense, useEffect, useId, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { motion } from "motion/react";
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
import { ProductCard } from "@/components/ProductCard";
import { ProductDetailModal } from "@/components/ProductDetailModal";
import {
  AtelierThreadVector,
  MyntraRibbonBar,
} from "@/components/motion/FashionVectors";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { useStore } from "@/context/StoreContext";
import { DEV_PREVIEW_CATALOGUE } from "@/lib/dev-preview-catalogue";
import { MOTION_TRANSITIONS, fadeUpVariants } from "@/lib/motion/presets";
import type {
  Category,
  Department,
  GarmentFit,
  Occasion,
  Product,
} from "@/lib/types";

const DEPARTMENTS: Array<"All" | Department> = [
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

const SORT_LABELS: Record<string, string> = {
  recommended: "Sort: Recommended",
  price_asc: "Price: Low to High",
  price_desc: "Price: High to Low",
  name_asc: "Name: A to Z",
};

function CatalogContent() {
  const searchParams = useSearchParams();
  const urlDepartment = searchParams.get("department") as Department | null;
  const urlCategory = searchParams.get("category") as Category | null;
  const urlOccasion = searchParams.get("occasion") as Occasion | null;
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
    getProductWithLiveStock,
  } = useStore();

  const searchInputId = useId();
  const brandSelectId = useId();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [backendError, setBackendError] = useState<string | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isMobileFilterOpen, setMobileFilterOpen] = useState(false);

  const [department, setDepartment] = useState<"All" | Department>(
    urlDepartment && (["Men", "Women", "Unisex"] as const).includes(urlDepartment)
      ? urlDepartment
      : "All"
  );
  const [category, setCategory] = useState<"All" | Category>(
    urlCategory && CATEGORIES.includes(urlCategory) ? urlCategory : "All"
  );
  const [occasion, setOccasion] = useState<"All" | Occasion>(
    urlOccasion && OCCASIONS.includes(urlOccasion) ? urlOccasion : "All"
  );
  const [garmentFit, setGarmentFit] = useState<"All" | GarmentFit>("All");
  const [brand, setBrand] = useState("All");
  const [size, setSize] = useState("All");
  const [minPrice, setMinPrice] = useState(0);
  const [maxPrice, setMaxPrice] = useState(6000);
  const [search, setSearch] = useState(urlQuery);
  const [sort, setSort] = useState("recommended");

  useEffect(() => {
    queueMicrotask(() => {
      if (
        urlDepartment &&
        (["Men", "Women", "Unisex"] as const).includes(urlDepartment)
      ) {
        setDepartment(urlDepartment);
      } else if (!urlDepartment) {
        setDepartment("All");
      }
      if (urlCategory && CATEGORIES.includes(urlCategory)) {
        setCategory(urlCategory);
      } else if (!urlCategory) {
        setCategory("All");
      }
      if (urlOccasion && OCCASIONS.includes(urlOccasion)) {
        setOccasion(urlOccasion);
      } else if (!urlOccasion) {
        setOccasion("All");
      }
      setSearch(urlQuery);
    });
  }, [urlDepartment, urlCategory, urlOccasion, urlQuery]);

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
            getProductWithLiveStock(p).sizes.includes(size as Product["sizes"][number])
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
        const json = await res.json();
        if (!res.ok) {
          const errMsg =
            typeof json?.error === "string"
              ? json.error
              : json?.error?.message;
          setBackendError(errMsg || "Catalogue service unavailable.");
          setProducts([]);
          return;
        }
        const payload = json?.success ? json.data : json;
        let items: Product[] = (payload?.products ?? []).map(
          getProductWithLiveStock
        );
        if (department !== "All") {
          items = items.filter((p) => p.department === department);
        }
        if (garmentFit !== "All") {
          items = items.filter((p) => p.garmentFit === garmentFit);
        }
        if (brand !== "All") {
          items = items.filter((p) => p.brand === brand);
        }
        if (sort === "name_asc") {
          items.sort((a, b) => a.name.localeCompare(b.name));
        }
        setProducts(items);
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
    getProductWithLiveStock,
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

  const activeFilterCount =
    (department !== "All" ? 1 : 0) +
    (category !== "All" ? 1 : 0) +
    (occasion !== "All" ? 1 : 0) +
    (garmentFit !== "All" ? 1 : 0) +
    (brand !== "All" ? 1 : 0) +
    (size !== "All" ? 1 : 0) +
    (maxPrice < 6000 ? 1 : 0) +
    (search.trim() ? 1 : 0);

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

  const heroLookA = DEV_PREVIEW_CATALOGUE[0];
  const heroLookB = DEV_PREVIEW_CATALOGUE[12];

  const renderFilterControls = () => (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#282C3F]">
          <SlidersHorizontal className="h-3.5 w-3.5 text-[#FF3F6C]" />
          Filters {activeFilterCount > 0 ? `(${activeFilterCount})` : ""}
        </span>
        <button
          type="button"
          onClick={resetFilters}
          className="text-[11px] font-bold text-[#FF3F6C] hover:underline"
        >
          Clear All
        </button>
      </div>

      {/* Department */}
      <div>
        <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#686B78]">
          Department
        </p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {DEPARTMENTS.map((dept) => (
            <button
              key={dept}
              type="button"
              onClick={() => setDepartment(dept)}
              className={`rounded-md border px-2.5 py-1 text-xs font-semibold transition ${department === dept
                ? "border-[#FF3F6C] bg-[#FFF0F4] text-[#FF3F6C]"
                : "border-[#EAEAEC] text-[#535766] hover:border-[#282C3F]"
                }`}
            >
              {dept}
            </button>
          ))}
        </div>
      </div>

      <Separator />

      {/* Category */}
      <div>
        <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#686B78]">
          Category
        </p>
        <div className="mt-2 flex flex-col gap-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-lg px-2.5 py-1.5 text-left text-xs font-semibold transition ${
                category === cat
                  ? "bg-[#FFF0F4] text-[#FF3F6C] font-bold"
                  : "text-[#535766] hover:bg-[#F5F5F6]"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <Separator />

      {/* Garment Cut */}
      <div>
        <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#686B78]">
          Garment Cut
        </p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {FITS.map((fit) => (
            <button
              key={fit}
              type="button"
              onClick={() => setGarmentFit(fit)}
              className={`rounded-xs border px-2.5 py-1 text-xs font-semibold transition ${
                garmentFit === fit
                  ? "border-[#282C3F] bg-[#282C3F] text-white"
                  : "border-[#EAEAEC] text-[#535766] hover:border-[#282C3F]"
              }`}
            >
              {fit}
            </button>
          ))}
        </div>
      </div>

      <Separator />

      {/* Brand */}
      <div>
        <Label
          htmlFor={brandSelectId}
          className="text-[11px] font-extrabold uppercase tracking-wider text-[#686B78]"
        >
          Brand
        </Label>
        <select
          id={brandSelectId}
          value={brand}
          onChange={(e) => setBrand(e.target.value)}
          className="mt-2 h-8 w-full rounded-lg border border-[#D4D5D9] bg-white px-2.5 text-xs font-semibold text-[#282C3F]"
        >
          {availableBrands.map((b) => (
            <option key={b} value={b}>
              {b === "All" ? "All Brands" : b}
            </option>
          ))}
        </select>
      </div>

      {/* Size Availability */}
      <div>
        <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#686B78]">
          Size Availability
        </p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {SIZES.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSize(s)}
              className={`rounded-md border px-2.5 py-1 text-xs font-bold transition ${size === s
                ? "border-[#FF3F6C] bg-[#FFF0F4] text-[#FF3F6C]"
                : "border-[#EAEAEC] text-[#535766] hover:border-[#282C3F]"
                }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Budget Ceiling */}
      <div>
        <div className="flex items-center justify-between text-[11px] font-extrabold uppercase tracking-wider text-[#686B78]">
          <span>Max Budget</span>
          <span className="tabular-nums text-[#282C3F]">
            ₹{maxPrice.toLocaleString("en-IN")}
          </span>
        </div>
        <input
          type="range"
          min={800}
          max={6000}
          step={200}
          value={maxPrice}
          onChange={(e) => setMaxPrice(Number(e.target.value))}
          aria-label="Maximum budget in rupees"
          className="mt-2 w-full accent-[#FF3F6C]"
        />
      </div>
    </div>
  );

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-5 sm:px-6 space-y-8">
      {/* Editorial Fashion Campaign Masthead */}
      <motion.section
        initial="hidden"
        animate="visible"
        variants={fadeUpVariants}
        className="relative overflow-hidden border border-[#E9E9ED] bg-[#FAF7F5] px-5 py-6 sm:px-9 sm:py-8"
      >
        <AtelierThreadVector className="absolute -right-10 -top-6 h-72 w-[560px] opacity-80" />

        <div className="relative grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
          <div className="space-y-4 lg:col-span-7">
            <div className="flex items-center gap-3">
              <MyntraRibbonBar className="h-[3px] w-14" />
              <p className="text-[11px] font-extrabold uppercase tracking-[0.22em] text-[#3E4152]">
                Myntra Studio Edition
              </p>
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-[#282C3F] sm:text-4xl lg:text-[42px] leading-[1.1]">
              Build Complete Looks. Buy Your Exact Fit First Time.
            </h1>
            <p className="max-w-xl text-sm text-[#535766] leading-relaxed">
              Curated Men, Women &amp; Unisex wardrobes across Casual, Ethnic,
              Party, and Office occasions—paired with explainable compatibility
              and garment-measured size confidence.
            </p>

            <div className="flex flex-wrap gap-3 pt-1">
              <Button
                size="lg"
                nativeButton={false}
                render={<Link href="/lookbook" />}
                className="rounded-[2px] bg-[#FF3F6C] px-7 text-xs font-extrabold uppercase tracking-wider text-white hover:bg-[#E62E5A]"
              >
                <Layers className="h-4 w-4" />
                Open Lookbook
              </Button>

              <Button
                type="button"
                size="lg"
                variant="outline"
                onClick={() => setFitModalOpen(true)}
                className="rounded-[2px] border-[#D4D5D9] bg-white px-5 text-xs font-extrabold uppercase tracking-wider text-[#282C3F] hover:border-[#282C3F] hover:bg-white"
              >
                <Ruler className="h-4 w-4 text-[#535766]" />
                {fitProfile
                  ? `Fit Profile: ${fitProfile.recommendedSize} (${fitProfile.preferredFit})`
                  : "Set Fit Profile"}
              </Button>

              <Button
                type="button"
                size="lg"
                variant="outline"
                onClick={() => setStylistOpen(true)}
                className="rounded-[2px] border-[#D4D5D9] bg-white px-5 text-xs font-extrabold uppercase tracking-wider text-[#282C3F] hover:border-[#282C3F] hover:bg-white"
              >
                <Sparkles className="h-4 w-4 text-[#F26A10]" />
                Look Recommender
              </Button>
            </div>
          </div>

          {/* Editorial Lookbook Preview Pair */}
          <div className="hidden lg:grid lg:col-span-5 grid-cols-2 gap-4">
            {[heroLookA, heroLookB].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectProduct(item)}
                className="group relative overflow-hidden bg-white text-left shadow-xs transition hover:shadow-md"
              >
                <div className="aspect-[3/4] w-full overflow-hidden bg-[#F5F5F6]">
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                  />
                </div>
                <div className="px-3 py-2.5">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#F26A10]">
                    {item.department} · {item.occasion}
                  </p>
                  <p className="truncate text-xs font-bold text-[#282C3F]">
                    {item.name}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </motion.section>

      {/* Shop by Department — Myntra Multi-Color Category Strip */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base sm:text-lg font-extrabold uppercase tracking-[0.16em] text-[#3E4152]">
            Shop By Department
          </h2>
          <MyntraRibbonBar className="hidden sm:block h-[3px] w-20" />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: "Men's Edit (12)", dept: "Men" as const, cat: "All" as const, accent: "#EE5F73" },
            { label: "Women's Edit (10)", dept: "Women" as const, cat: "All" as const, accent: "#FB56C1" },
            { label: "Footwear (4)", dept: "All" as const, cat: "Footwear" as const, accent: "#F26A10" },
            { label: "Accessories (3)", dept: "All" as const, cat: "Accessories" as const, accent: "#FD9F28" },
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
                style={{ borderTopColor: tile.accent }}
                className={`flex items-center justify-between border border-t-[3px] px-4 py-3.5 text-left text-xs font-extrabold uppercase tracking-wider transition ${
                  active
                    ? "border-[#282C3F] bg-[#FFF0F4] text-[#282C3F]"
                    : "border-[#E9E9ED] bg-white text-[#282C3F] hover:shadow-xs"
                }`}
              >
                <span>{tile.label}</span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#535766]" />
              </button>
            );
          })}
        </div>
      </section>

      {/* Honest Catalogue Provenance Note */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F5F5F6] pb-3 text-[11px] text-[#686B78]">
        <span>
          <strong className="text-[#282C3F]">
            Demonstration Catalogue (Independently Sourced):
          </strong>{" "}
          24 curated Men, Women &amp; Unisex demo items using editorial Unsplash
          photography (snapshot 2026-12-22). Not live Myntra inventory.
        </span>
      </div>

      {/* Search + Mobile Filter Trigger + Occasion Chips */}
      <section className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-1 max-w-xl gap-2">
          <div className="relative flex-1">
            <Label htmlFor={searchInputId} className="sr-only">
              Search products
            </Label>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#686B78]"
              aria-hidden="true"
            />
            <Input
              id={searchInputId}
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search kurtas, blazers, skirts, heels, sneakers..."
              className="h-9 bg-[#F5F5F6] pl-9 pr-8 text-sm focus:bg-white"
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

          <Sheet open={isMobileFilterOpen} onOpenChange={setMobileFilterOpen}>
            <SheetTrigger
              render={
                <Button
                  type="button"
                  variant="outline"
                  className="lg:hidden border-[#D4D5D9] text-xs font-bold text-[#282C3F]"
                />
              }
            >
              <Filter className="h-4 w-4" />
              Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
            </SheetTrigger>
            <SheetContent side="left" className="w-80 bg-white p-0">
              <SheetHeader className="border-b border-[#EAEAEC] px-5 py-4 text-left">
                <SheetTitle className="text-sm font-extrabold uppercase tracking-wider text-[#282C3F]">
                  Catalogue Filters
                </SheetTitle>
              </SheetHeader>
              <div className="flex-1 overflow-y-auto p-5">
                {renderFilterControls()}
              </div>
              <div className="border-t border-[#EAEAEC] p-4">
                <Button
                  type="button"
                  onClick={() => setMobileFilterOpen(false)}
                  className="w-full bg-[#FF3F6C] text-xs font-extrabold uppercase tracking-wider text-white hover:bg-[#E62E5A]"
                >
                  Apply Filters ({products.length})
                </Button>
              </div>
            </SheetContent>
          </Sheet>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {OCCASIONS.map((occ) => (
            <button
              key={occ}
              type="button"
              onClick={() => setOccasion(occ)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-bold transition ${occasion === occ
                ? "border-[#282C3F] bg-[#282C3F] text-white"
                : "border-[#D4D5D9] bg-white text-[#535766] hover:border-[#282C3F]"
                }`}
            >
              {occ === "All" ? "All Occasions" : occ}
            </button>
          ))}
        </div>
      </section>

      {/* Main Sidebar + Product Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <aside className="hidden lg:block lg:col-span-3">
          <div className="sticky top-20 rounded-2xl border border-[#EAEAEC] bg-white p-5">
            {renderFilterControls()}
          </div>
        </aside>

        <section className="lg:col-span-9 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EAEAEC] pb-3">
            <p className="text-xs font-bold text-[#535766] tabular-nums">
              {loading
                ? "Loading catalogue..."
                : `Showing ${products.length} ${products.length === 1 ? "item" : "items"}`}
            </p>

            <Select
              value={sort}
              onValueChange={(val) => {
                if (val) setSort(val);
              }}
            >
              <SelectTrigger
                aria-label="Sort products"
                className="h-8 w-48 border-[#D4D5D9] bg-white text-xs font-bold text-[#282C3F]"
              >
                <SelectValue>{SORT_LABELS[sort] ?? "Sort"}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="recommended">Sort: Recommended</SelectItem>
                <SelectItem value="price_asc">Price: Low to High</SelectItem>
                <SelectItem value="price_desc">Price: High to Low</SelectItem>
                <SelectItem value="name_asc">Name: A to Z</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {backendError && !devPreviewEnabled ? (
            <div className="rounded-2xl border border-[#FFD1DC] bg-[#FFF5F7] p-8 text-center space-y-3">
              <AlertCircle className="mx-auto h-10 w-10 text-[#FF3F6C]" />
              <h2 className="text-base font-extrabold text-[#282C3F]">
                Backend Database Not Configured
              </h2>
              <p className="mx-auto max-w-md text-xs text-[#535766] leading-relaxed">
                {backendError}
              </p>
              <Button
                type="button"
                onClick={() => setDevPreviewEnabled(true)}
                className="bg-[#282C3F] text-xs font-extrabold uppercase tracking-wider text-white hover:bg-[#3E4152]"
              >
                <Database className="h-4 w-4" />
                Preview Demonstration Catalogue ({DEV_PREVIEW_CATALOGUE.length} Items)
              </Button>
            </div>
          ) : loading ? (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <Skeleton key={n} className="aspect-[3/4] rounded-xl" />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#D4D5D9] p-12 text-center space-y-3">
              <p className="text-sm font-bold text-[#282C3F]">
                No items match the current filters
              </p>
              <Button
                type="button"
                onClick={resetFilters}
                className="bg-[#FF3F6C] text-xs font-bold text-white hover:bg-[#E62E5A]"
              >
                Reset All Filters
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
              {products.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onSelect={handleSelectProduct}
                />
              ))}
            </div>
          )}

          {/* Recently Viewed Strip */}
          {recentlyViewedProducts.length > 0 && (
            <section className="mt-8 rounded-2xl border border-[#EAEAEC] bg-[#FAFAFB] p-5 space-y-3">
              <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#282C3F]">
                Recently Viewed
              </h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-6">
                {recentlyViewedProducts.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectProduct(item)}
                    className="group rounded-xl border border-[#EAEAEC] bg-white p-2 text-left transition hover:border-[#FF3F6C]"
                  >
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      loading="lazy"
                      className="aspect-[3/4] w-full rounded-lg bg-[#F5F5F6] object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                    <p className="mt-1.5 truncate text-[11px] font-bold text-[#282C3F]">
                      {item.name}
                    </p>
                    <p className="text-[11px] font-extrabold tabular-nums text-[#FF3F6C]">
                      ₹{item.price.toLocaleString("en-IN")}
                    </p>
                  </button>
                ))}
              </div>
            </section>
          )}
        </section>
      </div>

      {/* Floating Lookbook Summary Bar */}
      {outfitCount > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={MOTION_TRANSITIONS.gentleSpring}
          className="fixed bottom-20 right-4 z-30 xl:bottom-5 xl:right-5"
        >
          <Link
            href="/lookbook"
            className="flex items-center gap-3 rounded-full bg-[#282C3F] px-5 py-3 text-xs font-extrabold text-white shadow-xl transition hover:bg-[#3E4152]"
          >
            <Layers className="h-4 w-4 text-[#FF3F6C]" />
            <span>
              Lookbook: {outfitCount}/4 · ₹{outfitTotal.toLocaleString("en-IN")}
            </span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </motion.div>
      )}

      <ProductDetailModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
      />
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {[1, 2, 3, 4].map((n) => (
              <Skeleton key={n} className="aspect-[3/4] rounded-xl" />
            ))}
          </div>
        </div>
      }
    >
      <CatalogContent />
    </Suspense>
  );
}
