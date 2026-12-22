"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Layers,
  PackageCheck,
  Ruler,
  ShoppingBag,
  Sparkles,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";

export function Navbar() {
  const pathname = usePathname();
  const {
    cart,
    setCartOpen,
    fitProfile,
    setFitModalOpen,
    setStylistOpen,
    outfitDraft,
  } = useStore();

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const outfitCount = Object.values(outfitDraft).filter(Boolean).length;

  const navItems = [
    { href: "/", label: "Catalog", icon: null },
    {
      href: "/lookbook",
      label: "Outfit Builder",
      icon: Layers,
      badge: outfitCount > 0 ? outfitCount : null,
    },
    { href: "/orders", label: "Orders & Fit Loop", icon: PackageCheck },
    { href: "/insights", label: "Store Insights", icon: BarChart3 },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[#EAEAEC] bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-[#FF3F6C] via-[#FF527B] to-[#FF905A] text-white font-extrabold text-lg shadow-sm">
              M
            </div>
            <div className="leading-tight">
              <span className="block text-sm font-extrabold tracking-tight text-[#282C3F]">
                MYNTRA <span className="text-[#FF3F6C]">STUDIO</span>
              </span>
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#7E818C]">
                Smart Lookbook &amp; Fit
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            {navItems.map((item) => {
              const active = pathname === item.href;
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-1.5 rounded-md px-3 py-2 text-xs font-bold uppercase tracking-wide transition-colors ${
                    active
                      ? "bg-[#FFF0F4] text-[#FF3F6C]"
                      : "text-[#282C3F] hover:bg-[#F5F5F6]"
                  }`}
                >
                  {Icon && <Icon className="h-3.5 w-3.5" />}
                  {item.label}
                  {item.badge ? (
                    <span className="ml-1 rounded-full bg-[#FF3F6C] px-1.5 py-0.5 text-[10px] font-bold text-white">
                      {item.badge}
                    </span>
                  ) : null}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => setStylistOpen(true)}
            className="flex items-center gap-1.5 rounded-full border border-[#FFD1DC] bg-[#FFF5F7] px-3 py-1.5 text-xs font-bold text-[#FF3F6C] transition hover:bg-[#FFE6EC]"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">AI Stylist</span>
          </button>

          <button
            type="button"
            onClick={() => setFitModalOpen(true)}
            className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition ${
              fitProfile
                ? "border-[#03A685]/40 bg-[#E6F7F3] text-[#03A685]"
                : "border-[#D4D5D9] bg-white text-[#282C3F] hover:bg-[#F5F5F6]"
            }`}
          >
            <Ruler className="h-3.5 w-3.5" />
            {fitProfile ? (
              <span>
                My Fit: <strong>{fitProfile.recommendedSize ?? "M"}</strong>
              </span>
            ) : (
              <span>Size Advisor</span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setCartOpen(true)}
            aria-label="Open shopping bag"
            className="relative flex items-center gap-1.5 rounded-full bg-[#282C3F] px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-[#3E4152]"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Bag</span>
            {cartCount > 0 && (
              <span className="rounded-full bg-[#FF3F6C] px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                {cartCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Mobile bottom-strip nav */}
      <nav className="flex md:hidden items-center justify-around border-t border-[#EAEAEC] bg-white px-2 py-1.5">
        {navItems.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`rounded px-2 py-1 text-[11px] font-bold ${
                active ? "text-[#FF3F6C]" : "text-[#535766]"
              }`}
            >
              {item.label}
              {item.badge ? ` (${item.badge})` : ""}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
