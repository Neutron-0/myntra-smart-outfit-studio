"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import {
  BarChart3,
  Heart,
  Home,
  Layers,
  Menu,
  PackageCheck,
  Ruler,
  Search,
  ShoppingBag,
  Sparkles,
  User,
} from "lucide-react";
import { CommandSearch } from "@/components/navigation/CommandSearch";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "@/components/ui/navigation-menu";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Link000 } from "@/components/ui/skiper-ui/skiper40";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useStore } from "@/context/StoreContext";
import { MOTION_TRANSITIONS } from "@/lib/motion/presets";

const MEN_MEGA = [
  {
    heading: "Topwear & Ethnic",
    links: [
      { label: "All Men's Edit (12)", href: "/?department=Men" },
      { label: "Casual & Linen Shirts", href: "/?department=Men&category=Tops" },
      { label: "Mandarin Kurtas", href: "/?department=Men&q=Kurta" },
      { label: "Jackets & Layers", href: "/?department=Men&q=Jacket" },
    ],
  },
  {
    heading: "Bottoms, Footwear & Acc.",
    links: [
      { label: "Jeans & Trousers", href: "/?department=Men&category=Bottoms" },
      { label: "Boots & Loafers", href: "/?department=Men&category=Footwear" },
      { label: "Watches & Unisex", href: "/?department=Men&category=Accessories" },
      { label: "Unisex Edit (2)", href: "/?department=Unisex" },
    ],
  },
];

const WOMEN_MEGA = [
  {
    heading: "Western & Indian Wear",
    links: [
      { label: "All Women's Edit (10)", href: "/?department=Women" },
      { label: "Tops & Workwear Shirts", href: "/?department=Women&category=Tops" },
      { label: "Chanderi Festive Kurtas", href: "/?department=Women&q=Kurta" },
      { label: "Skirts, Jeans & Trousers", href: "/?department=Women&category=Bottoms" },
    ],
  },
  {
    heading: "Footwear & Bags",
    links: [
      { label: "Block Heels", href: "/?department=Women&category=Footwear" },
      { label: "Structured Totes", href: "/?department=Women&category=Accessories" },
      { label: "Party & Festive Looks", href: "/?department=Women&occasion=Party" },
      { label: "Unisex Sunglasses & Sneakers", href: "/?department=Unisex" },
    ],
  },
];

export function Navbar() {
  const pathname = usePathname();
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

  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const outfitCount = Object.values(outfitDraft).filter(Boolean).length;

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[#EAEAEC] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-1.5 px-3 sm:gap-3 sm:px-6">
          {/* Left: Mobile Drawer Trigger + Brand + Mega Menu */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="xl:hidden text-[#282C3F]"
                    aria-label="Open navigation menu"
                  />
                }
              >
                <Menu className="h-5 w-5" />
              </SheetTrigger>
              <SheetContent side="left" className="w-80 bg-white p-0">
                <SheetHeader className="border-b border-[#EAEAEC] px-5 py-4 text-left">
                  <SheetTitle className="flex items-center gap-2 text-sm font-extrabold tracking-tight text-[#282C3F]">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#FF3F6C] text-xs font-extrabold text-white">
                      M
                    </span>
                    MYNTRA <span className="text-[#FF3F6C]">STUDIO</span>
                  </SheetTitle>
                </SheetHeader>
                <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
                  <div>
                    <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#686B78]">
                      Departments
                    </p>
                    <div className="mt-2 grid gap-1.5">
                      {[
                        { label: "All Catalogue (24)", href: "/" },
                        { label: "Men's Edit (12)", href: "/?department=Men" },
                        { label: "Women's Edit (10)", href: "/?department=Women" },
                        { label: "Unisex Edit (2)", href: "/?department=Unisex" },
                        { label: "Footwear (4)", href: "/?category=Footwear" },
                        { label: "Accessories (3)", href: "/?category=Accessories" },
                      ].map((item) => (
                        <Link
                          key={item.label}
                          href={item.href}
                          onClick={() => setMobileMenuOpen(false)}
                          className="rounded-lg px-3 py-2 text-sm font-semibold text-[#282C3F] hover:bg-[#F5F5F6]"
                        >
                          {item.label}
                        </Link>
                      ))}
                    </div>
                  </div>
                  <Separator />
                  <div>
                    <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#686B78]">
                      Studio &amp; Tools
                    </p>
                    <div className="mt-2 grid gap-1.5">
                      <Link
                        href="/lookbook"
                        onClick={() => setMobileMenuOpen(false)}
                        className="flex items-center justify-between rounded-lg px-3 py-2 text-sm font-semibold text-[#282C3F] hover:bg-[#FFF0F4]"
                      >
                        <span>Interactive Lookbook</span>
                        {outfitCount > 0 && (
                          <Badge className="bg-[#FF3F6C] text-white">
                            {outfitCount}
                          </Badge>
                        )}
                      </Link>
                      <Link
                        href="/orders"
                        onClick={() => setMobileMenuOpen(false)}
                        className="rounded-lg px-3 py-2 text-sm font-semibold text-[#282C3F] hover:bg-[#F5F5F6]"
                      >
                        Orders &amp; Fit Feedback
                      </Link>
                      <Link
                        href="/insights"
                        onClick={() => setMobileMenuOpen(false)}
                        className="rounded-lg px-3 py-2 text-sm font-semibold text-[#282C3F] hover:bg-[#F5F5F6]"
                      >
                        Store Insights
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          setMobileMenuOpen(false);
                          setStylistOpen(true);
                        }}
                        className="rounded-lg px-3 py-2 text-left text-sm font-semibold text-[#FF3F6C] hover:bg-[#FFF0F4]"
                      >
                        Smart Look Recommender
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMobileMenuOpen(false);
                          setFitModalOpen(true);
                        }}
                        className="rounded-lg px-3 py-2 text-left text-sm font-semibold text-[#03A685] hover:bg-[#E6F7F3]"
                      >
                        Size &amp; Fit Confidence Advisor
                      </button>
                    </div>
                  </div>
                </div>
              </SheetContent>
            </Sheet>

            <Link href="/" className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FF3F6C] text-white font-extrabold text-base shadow-xs">
                M
              </div>
              <span className="text-xs sm:text-sm font-extrabold tracking-tight text-[#282C3F] whitespace-nowrap">
                MYNTRA <span className="hidden sm:inline text-[#FF3F6C]">STUDIO</span>
              </span>
            </Link>

            {/* Desktop Mega Menu Navigation */}
            <div className="hidden xl:flex items-center gap-1 ml-2">
              <NavigationMenu>
                <NavigationMenuList className="gap-0.5">
                  <NavigationMenuItem>
                    <NavigationMenuTrigger className="h-9 bg-transparent px-2.5 text-xs font-extrabold uppercase tracking-wider text-[#282C3F] hover:bg-[#F5F5F6] hover:text-[#FF3F6C]">
                      Men
                    </NavigationMenuTrigger>
                    <NavigationMenuContent className="w-[460px] p-4">
                      <div className="grid grid-cols-2 gap-4">
                        {MEN_MEGA.map((group) => (
                          <div key={group.heading} className="space-y-2">
                            <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#FF3F6C]">
                              {group.heading}
                            </p>
                            <ul className="space-y-1">
                              {group.links.map((item) => (
                                <li key={item.label}>
                                  <NavigationMenuLink
                                    render={<Link href={item.href} />}
                                    className="block rounded-md px-2 py-1.5 text-xs font-semibold text-[#282C3F] hover:bg-[#F5F5F6] hover:text-[#FF3F6C]"
                                  >
                                    {item.label}
                                  </NavigationMenuLink>
                                </li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                    </NavigationMenuContent>
                  </NavigationMenuItem>

                  <NavigationMenuItem>
                    <NavigationMenuTrigger className="h-9 bg-transparent px-2.5 text-xs font-extrabold uppercase tracking-wider text-[#282C3F] hover:bg-[#F5F5F6] hover:text-[#FF3F6C]">
                      Women
                    </NavigationMenuTrigger>
                    <NavigationMenuContent className="w-[460px] p-4">
                      <div className="grid grid-cols-2 gap-4">
                        {WOMEN_MEGA.map((group) => (
                          <div key={group.heading} className="space-y-2">
                            <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#FF3F6C]">
                              {group.heading}
                            </p>
                            <ul className="space-y-1">
                              {group.links.map((item) => (
                                <li key={item.label}>
                                  <NavigationMenuLink
                                    render={<Link href={item.href} />}
                                    className="block rounded-md px-2 py-1.5 text-xs font-semibold text-[#282C3F] hover:bg-[#F5F5F6] hover:text-[#FF3F6C]"
                                  >
                                    {item.label}
                                  </NavigationMenuLink>
                                </li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                    </NavigationMenuContent>
                  </NavigationMenuItem>
                </NavigationMenuList>
              </NavigationMenu>

              <span className="mx-1 h-4 w-px bg-[#EAEAEC]" aria-hidden="true" />

              <nav
                aria-label="Studio navigation"
                className="flex items-center gap-1"
              >
                <Link000
                  href="/lookbook"
                  className={`rounded-md px-2.5 py-1.5 text-xs font-extrabold uppercase tracking-wider whitespace-nowrap ${
                    pathname === "/lookbook"
                      ? "bg-[#FFF0F4] text-[#FF3F6C]"
                      : "text-[#282C3F] hover:text-[#FF3F6C]"
                  }`}
                >
                  <Layers className="mr-1 inline h-3.5 w-3.5" />
                  Lookbook
                  {outfitCount > 0 && (
                    <span className="ml-1.5 rounded-full bg-[#FF3F6C] px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                      {outfitCount}
                    </span>
                  )}
                </Link000>

                <Link000
                  href="/orders"
                  className={`rounded-md px-2.5 py-1.5 text-xs font-extrabold uppercase tracking-wider whitespace-nowrap ${
                    pathname === "/orders"
                      ? "bg-[#FFF0F4] text-[#FF3F6C]"
                      : "text-[#282C3F] hover:text-[#FF3F6C]"
                  }`}
                >
                  Orders
                </Link000>

                <Link000
                  href="/insights"
                  className={`rounded-md px-2.5 py-1.5 text-xs font-extrabold uppercase tracking-wider whitespace-nowrap ${
                    pathname === "/insights"
                      ? "bg-[#FFF0F4] text-[#FF3F6C]"
                      : "text-[#282C3F] hover:text-[#FF3F6C]"
                  }`}
                >
                  Insights
                </Link000>
              </nav>
            </div>
          </div>

          {/* Center-Right: Command Search Trigger */}
          <div className="flex shrink-0 xl:flex-1 justify-end xl:justify-center xl:max-w-xs">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search products and brands"
              className="flex h-8 w-8 lg:h-9 lg:w-full items-center justify-center lg:justify-between gap-2 rounded-lg border border-[#EAEAEC] bg-[#F5F5F6] lg:px-2.5 text-xs text-[#686B78] transition hover:border-[#D4D5D9] hover:bg-white"
            >
              <span className="flex items-center gap-2 truncate">
                <Search className="h-3.5 w-3.5 shrink-0 text-[#535766]" />
                <span className="hidden lg:inline truncate">
                  Search shirts, kurtas, heels...
                </span>
              </span>
              <kbd className="hidden xl:inline-flex items-center rounded border border-[#D4D5D9] bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#686B78]">
                ⌘K
              </kbd>
            </button>
          </div>

          {/* Right Action Cluster */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setStylistOpen(true)}
                    aria-label="Open Smart Look Recommender"
                    className="hidden sm:inline-flex rounded-full border-[#FFD1DC] bg-[#FFF5F7] text-[#FF3F6C] hover:bg-[#FFE6EC] hover:text-[#FF3F6C]"
                  />
                }
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span className="hidden lg:inline">Recommender</span>
              </TooltipTrigger>
              <TooltipContent>Smart Look Recommender</TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setFitModalOpen(true)}
                    aria-label={
                      fitProfile
                        ? `Edit fit profile, recommended size ${fitProfile.recommendedSize ?? "M"}`
                        : "Open Size Advisor"
                    }
                    className={`rounded-full ${
                      fitProfile
                        ? "border-[#03A685]/40 bg-[#E6F7F3] text-[#03A685] hover:bg-[#D5F3EC] hover:text-[#03A685]"
                        : "border-[#D4D5D9] bg-white text-[#282C3F]"
                    }`}
                  />
                }
              >
                <Ruler className="h-3.5 w-3.5" />
                <span>
                  {fitProfile ? `Fit: ${fitProfile.recommendedSize ?? "M"}` : "Fit"}
                </span>
              </TooltipTrigger>
              <TooltipContent>Size &amp; Fit Confidence Profile</TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setAuthModalOpen(true)}
                    aria-label={
                      user
                        ? "Account profile"
                        : authConfigured
                        ? "Sign in"
                        : "Guest demo mode info"
                    }
                    className="rounded-full border-[#EAEAEC] px-2.5 text-[#282C3F]"
                  />
                }
              >
                <User className="h-3.5 w-3.5" />
                <span className="hidden 2xl:inline">
                  {user
                    ? user.displayName || "Account"
                    : authConfigured
                    ? "Sign In"
                    : "Guest Demo"}
                </span>
              </TooltipTrigger>
              <TooltipContent>
                {authConfigured ? "Account & Profile" : "Guest Demo Mode Active"}
              </TooltipContent>
            </Tooltip>

            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              onClick={() => setWishlistOpen(true)}
              aria-label={`Open wishlist (${wishlist.length} items)`}
              className="relative rounded-full border-[#EAEAEC] text-[#282C3F]"
            >
              <Heart className="h-3.5 w-3.5" />
              {wishlist.length > 0 && (
                <span className="absolute -right-1 -top-1 rounded-full bg-[#FF3F6C] px-1.5 text-[10px] font-extrabold text-white tabular-nums">
                  {wishlist.length}
                </span>
              )}
            </Button>

            <Button
              type="button"
              size="sm"
              onClick={() => setCartOpen(true)}
              aria-label={`Open shopping bag (${cartCount} items)`}
              className="rounded-full bg-[#282C3F] text-white hover:bg-[#3E4152]"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Bag</span>
              {cartCount > 0 && (
                <motion.span
                  key={cartCount}
                  initial={{ scale: 0.75 }}
                  animate={{ scale: 1 }}
                  transition={MOTION_TRANSITIONS.snappySpring}
                  className="rounded-full bg-[#FF3F6C] px-1.5 py-0.5 text-[10px] font-extrabold text-white tabular-nums"
                >
                  {cartCount}
                </motion.span>
              )}
            </Button>
          </div>
        </div>
      </header>

      {/* Dedicated Mobile & Tablet Bottom Navigation Bar */}
      <nav
        aria-label="Mobile bottom navigation"
        className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-[#EAEAEC] bg-white/95 px-2 py-1.5 backdrop-blur-md xl:hidden"
      >
        {[
          { label: "Shop", href: "/", icon: Home, active: pathname === "/" },
          {
            label: outfitCount > 0 ? `Look (${outfitCount})` : "Lookbook",
            href: "/lookbook",
            icon: Layers,
            active: pathname === "/lookbook",
          },
          {
            label: "Orders",
            href: "/orders",
            icon: PackageCheck,
            active: pathname === "/orders",
          },
          {
            label: "Insights",
            href: "/insights",
            icon: BarChart3,
            active: pathname === "/insights",
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={item.active ? "page" : undefined}
              className={`relative flex flex-col items-center gap-0.5 rounded-lg px-3 py-1 text-[10px] font-bold transition ${
                item.active ? "text-[#FF3F6C]" : "text-[#535766]"
              }`}
            >
              {item.active && (
                <motion.span
                  layoutId="mobile-nav-pill"
                  transition={MOTION_TRANSITIONS.layout}
                  className="absolute inset-0 -z-10 rounded-lg bg-[#FFF0F4]"
                />
              )}
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setFitModalOpen(true)}
          className="flex flex-col items-center gap-0.5 rounded-lg px-3 py-1 text-[10px] font-bold text-[#03A685]"
        >
          <Ruler className="h-4 w-4" />
          <span>{fitProfile ? `Fit ${fitProfile.recommendedSize}` : "Fit"}</span>
        </button>
      </nav>

      <CommandSearch open={searchOpen} onOpenChange={setSearchOpen} />
    </>
  );
}
