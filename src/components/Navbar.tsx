"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  Heart,
  Layers,
  PackageCheck,
  Ruler,
  Search,
  ShoppingBag,
  Sparkles,
  User,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";

const CATEGORY_LINKS = [
  { label: "Tops", href: "/?category=Tops" },
  { label: "Bottoms", href: "/?category=Bottoms" },
  { label: "Footwear", href: "/?category=Footwear" },
  { label: "Accessories", href: "/?category=Accessories" },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const {
    user,
    authConfigured,
    setAuthModalOpen,
    cart,
    setCartOpen,
    wishlist,
    setWishlistOpen,
    fitProfile,
    setFitModalOpen,
    setStylistOpen,
    outfitDraft,
  } = useStore();

  const [searchQuery, setSearchQuery] = useState("");
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const outfitCount = Object.values(outfitDraft).filter(Boolean).length;

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    router.push(q ? `/?q=${encodeURIComponent(q)}` : "/");
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#EAEAEC] bg-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex shrink-0 items-center gap-3">
          <Link href="/" className="flex items-center gap-2 shrink-0">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FF3F6C] text-white font-extrabold text-base">
              M
            </div>
            <span className="text-sm font-extrabold tracking-tight text-[#282C3F] whitespace-nowrap">
              MYNTRA <span className="hidden sm:inline text-[#FF3F6C]">STUDIO</span>
            </span>
          </Link>

          <nav
            aria-label="Primary categories and studio"
            className="hidden xl:flex shrink-0 items-center gap-0.5"
          >
            {CATEGORY_LINKS.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className="rounded-md px-2 py-1.5 text-[11px] font-bold uppercase tracking-wide text-[#282C3F] transition-colors hover:bg-[#F5F5F6] hover:text-[#FF3F6C] whitespace-nowrap"
              >
                {item.label}
              </Link>
            ))}
            <span className="mx-0.5 h-4 w-px bg-[#EAEAEC]" aria-hidden="true" />
            <Link
              href="/lookbook"
              className={`flex items-center gap-1 rounded-md px-2 py-1.5 text-[11px] font-bold uppercase tracking-wide whitespace-nowrap ${
                pathname === "/lookbook"
                  ? "bg-[#FFF0F4] text-[#FF3F6C]"
                  : "text-[#282C3F] hover:bg-[#F5F5F6]"
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              Lookbook
              {outfitCount > 0 && (
                <span className="ml-0.5 rounded-full bg-[#FF3F6C] px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                  {outfitCount}
                </span>
              )}
            </Link>
            <Link
              href="/orders"
              className={`flex items-center gap-1 rounded-md px-2 py-1.5 text-[11px] font-bold uppercase tracking-wide whitespace-nowrap ${
                pathname === "/orders"
                  ? "bg-[#FFF0F4] text-[#FF3F6C]"
                  : "text-[#282C3F] hover:bg-[#F5F5F6]"
              }`}
            >
              <PackageCheck className="h-3.5 w-3.5" />
              Orders
            </Link>
            <Link
              href="/insights"
              className={`flex items-center gap-1 rounded-md px-2 py-1.5 text-[11px] font-bold uppercase tracking-wide whitespace-nowrap ${
                pathname === "/insights"
                  ? "bg-[#FFF0F4] text-[#FF3F6C]"
                  : "text-[#282C3F] hover:bg-[#F5F5F6]"
              }`}
            >
              <BarChart3 className="h-3.5 w-3.5" />
              Insights
            </Link>
          </nav>
        </div>

        {/* Desktop Search */}
        <search className="hidden xl:block flex-1 min-w-0 max-w-[180px]">
          <form onSubmit={handleSearch} className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#686B78]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search shirts, kurtas, sneakers..."
              aria-label="Search products"
              className="w-full rounded-lg border border-[#EAEAEC] bg-[#F5F5F6] py-1.5 pl-8 pr-3 text-xs text-[#282C3F] focus:border-[#D4D5D9] focus:bg-white"
            />
          </form>
        </search>

        {/* Action Cluster */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setStylistOpen(true)}
            aria-label="Open Look Recommender"
            className="hidden sm:inline-flex items-center gap-1 rounded-full border border-[#FFD1DC] bg-[#FFF5F7] px-2.5 py-1.5 text-xs font-bold text-[#FF3F6C] hover:bg-[#FFE6EC] whitespace-nowrap"
          >
            <Sparkles className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden md:inline">Style Guide</span>
          </button>

          <button
            type="button"
            onClick={() => setFitModalOpen(true)}
            aria-label={
              fitProfile
                ? `Edit fit profile, recommended size ${fitProfile.recommendedSize ?? "M"}`
                : "Open Size Advisor"
            }
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1.5 text-xs font-bold whitespace-nowrap ${
              fitProfile
                ? "border-[#03A685]/40 bg-[#E6F7F3] text-[#03A685]"
                : "border-[#D4D5D9] bg-white text-[#282C3F] hover:bg-[#F5F5F6]"
            }`}
          >
            <Ruler className="h-3.5 w-3.5 shrink-0" />
            <span>{fitProfile ? `Fit: ${fitProfile.recommendedSize ?? "M"}` : "Fit"}</span>
          </button>

          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            aria-label={
              user
                ? "Account profile"
                : authConfigured
                ? "Sign in"
                : "Guest demo mode info"
            }
            className="inline-flex items-center gap-1 rounded-full border border-[#EAEAEC] p-2 sm:px-2.5 sm:py-1.5 text-xs font-bold text-[#282C3F] hover:bg-[#F5F5F6] whitespace-nowrap"
          >
            <User className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden 2xl:inline">
              {user
                ? user.displayName || "Account"
                : authConfigured
                ? "Sign In"
                : "Guest Demo"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setWishlistOpen(true)}
            aria-label={`Open wishlist (${wishlist.length} items)`}
            className="relative inline-flex items-center justify-center rounded-full border border-[#EAEAEC] p-2 text-[#282C3F] hover:bg-[#F5F5F6]"
          >
            <Heart className="h-3.5 w-3.5" />
            {wishlist.length > 0 && (
              <span className="absolute -right-1 -top-1 rounded-full bg-[#FF3F6C] px-1.5 text-[10px] font-extrabold text-white">
                {wishlist.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setCartOpen(true)}
            aria-label={`Open shopping bag (${cartCount} items)`}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#282C3F] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#3E4152] whitespace-nowrap"
          >
            <ShoppingBag className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden sm:inline">Bag</span>
            {cartCount > 0 && (
              <span className="rounded-full bg-[#FF3F6C] px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                {cartCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Mobile & Tablet Compact Navigation Strip */}
      <nav
        aria-label="Mobile and tablet navigation"
        className="flex xl:hidden items-center gap-2 overflow-x-auto border-t border-[#F5F5F6] bg-white px-4 py-2"
      >
        <Link
          href="/"
          className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${
            pathname === "/"
              ? "bg-[#282C3F] text-white"
              : "bg-[#F5F5F6] text-[#535766]"
          }`}
        >
          Catalog
        </Link>
        <Link
          href="/lookbook"
          className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${
            pathname === "/lookbook"
              ? "bg-[#282C3F] text-white"
              : "bg-[#F5F5F6] text-[#535766]"
          }`}
        >
          Lookbook{outfitCount > 0 ? ` (${outfitCount})` : ""}
        </Link>
        <Link
          href="/orders"
          className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${
            pathname === "/orders"
              ? "bg-[#282C3F] text-white"
              : "bg-[#F5F5F6] text-[#535766]"
          }`}
        >
          Orders
        </Link>
        <Link
          href="/insights"
          className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${
            pathname === "/insights"
              ? "bg-[#282C3F] text-white"
              : "bg-[#F5F5F6] text-[#535766]"
          }`}
        >
          Insights
        </Link>
      </nav>
    </header>
  );
}
