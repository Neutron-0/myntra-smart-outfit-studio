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
import { StudioLogoVector } from "@/components/motion/FashionVectors";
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
      <header className="sticky top-0 z-40 border-b border-[#F0F0F2] bg-white shadow-[0_4px_12px_rgba(0,0,0,0.04)]">
        <div className="mx-auto flex h-[72px] max-w-[1400px] items-center justify-between gap-2 px-3 sm:gap-4 sm:px-6">
          {/* Left: Mobile Drawer + Brand Ribbon Logo + Myntra Nav */}
          <div className="flex shrink-0 items-center gap-2 sm:gap-4">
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
                    <StudioLogoVector className="h-7 w-7" />
                    <span>
                      MYNTRA <span className="text-[#FF3F6C]">STUDIO</span>
                    </span>
                  </SheetTitle>
                </SheetHeader>
                <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
                  <div>
                    <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#686B78]">
                      Departments
                    </p>
                    <div className="mt-2 grid gap-1">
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
                          className="rounded-md px-3 py-2 text-sm font-semibold text-[#282C3F] hover:bg-[#F5F5F6]"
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
                    <div className="mt-2 grid gap-1">
                      <Link
                        href="/lookbook"
                        onClick={() => setMobileMenuOpen(false)}
                        className="flex items-center justify-between rounded-md px-3 py-2 text-sm font-semibold text-[#282C3F] hover:bg-[#FFF0F4]"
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
                        className="rounded-md px-3 py-2 text-sm font-semibold text-[#282C3F] hover:bg-[#F5F5F6]"
                      >
                        Orders &amp; Fit Feedback
                      </Link>
                      <Link
                        href="/insights"
                        onClick={() => setMobileMenuOpen(false)}
                        className="rounded-md px-3 py-2 text-sm font-semibold text-[#282C3F] hover:bg-[#F5F5F6]"
                      >
                        Store Insights
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          setMobileMenuOpen(false);
                          setStylistOpen(true);
                        }}
                        className="rounded-md px-3 py-2 text-left text-sm font-semibold text-[#FF3F6C] hover:bg-[#FFF0F4]"
                      >
                        Smart Look Recommender
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMobileMenuOpen(false);
                          setFitModalOpen(true);
                        }}
                        className="rounded-md px-3 py-2 text-left text-sm font-semibold text-[#03A685] hover:bg-[#E6F7F3]"
                      >
                        Size &amp; Fit Confidence Advisor
                      </button>
                    </div>
                  </div>
                </div>
              </SheetContent>
            </Sheet>

            <Link href="/" className="flex items-center gap-2 shrink-0 group">
              <StudioLogoVector className="h-8 w-8 transition-transform duration-200 group-hover:scale-105" />
              <div className="flex flex-col leading-none">
                <span className="text-xs sm:text-sm font-black tracking-tight text-[#282C3F] whitespace-nowrap">
                  MYNTRA{" "}
                  <span className="hidden sm:inline text-[#FF3F6C]">STUDIO</span>
                </span>
                <span className="hidden sm:block text-[9px] font-bold uppercase tracking-[0.18em] text-[#686B78]">
                  Outfit &amp; Fit Lab
                </span>
              </div>
            </Link>

            {/* Desktop Mega Menu + Studio Links with Animated Underline */}
            <div className="hidden xl:flex items-center gap-1 ml-3">
              <NavigationMenu>
                <NavigationMenuList className="gap-0">
                  <NavigationMenuItem>
                    <NavigationMenuTrigger className="h-[72px] rounded-none bg-transparent px-3 text-xs font-extrabold uppercase tracking-wider text-[#282C3F] hover:bg-transparent hover:text-[#FF3F6C]">
                      Men
                    </NavigationMenuTrigger>
                    <NavigationMenuContent className="w-[460px] p-5">
                      <div className="grid grid-cols-2 gap-5">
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
                                    className="block rounded-sm px-2 py-1.5 text-xs font-medium text-[#282C3F] hover:bg-[#F5F5F6] hover:font-bold hover:text-[#FF3F6C]"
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
                    <NavigationMenuTrigger className="h-[72px] rounded-none bg-transparent px-3 text-xs font-extrabold uppercase tracking-wider text-[#282C3F] hover:bg-transparent hover:text-[#FF3F6C]">
                      Women
                    </NavigationMenuTrigger>
                    <NavigationMenuContent className="w-[460px] p-5">
                      <div className="grid grid-cols-2 gap-5">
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
                                    className="block rounded-sm px-2 py-1.5 text-xs font-medium text-[#282C3F] hover:bg-[#F5F5F6] hover:font-bold hover:text-[#FF3F6C]"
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

              <nav
                aria-label="Studio navigation"
                className="flex h-[72px] items-center gap-1"
              >
                {[
                  { href: "/lookbook", label: "Lookbook", badge: outfitCount },
                  { href: "/orders", label: "Orders", badge: 0 },
                  { href: "/insights", label: "Insights", badge: 0 },
                ].map((navItem) => {
                  const active = pathname === navItem.href;
                  return (
                    <Link
                      key={navItem.href}
                      href={navItem.href}
                      className={`relative flex h-full items-center gap-1.5 px-3 text-xs font-extrabold uppercase tracking-wider whitespace-nowrap transition-colors ${
                        active
                          ? "text-[#FF3F6C]"
                          : "text-[#282C3F] hover:text-[#FF3F6C]"
                      }`}
                    >
                      <span>{navItem.label}</span>
                      {navItem.badge > 0 && (
                        <span className="rounded-full bg-[#FF3F6C] px-1.5 py-0.5 text-[10px] font-extrabold leading-none text-white">
                          {navItem.badge}
                        </span>
                      )}
                      {active && (
                        <motion.span
                          layoutId="desktop-nav-underline"
                          transition={MOTION_TRANSITIONS.layout}
                          className="absolute inset-x-2 bottom-0 h-[3px] bg-[#FF3F6C]"
                        />
                      )}
                    </Link>
                  );
                })}
              </nav>
            </div>
          </div>

          {/* Center: Clean Myntra Search Bar */}
          <div className="flex shrink-0 xl:flex-1 justify-end xl:justify-center xl:max-w-md">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search products and brands"
              className="flex h-9 w-9 lg:h-10 lg:w-full items-center justify-center lg:justify-between gap-2 rounded-sm border border-[#F5F5F6] bg-[#F5F5F6] lg:px-3.5 text-xs text-[#686B78] transition hover:border-[#D4D5D9] hover:bg-white"
            >
              <span className="flex items-center gap-2.5 truncate">
                <Search className="h-4 w-4 shrink-0 text-[#535766]" />
                <span className="hidden lg:inline truncate font-normal">
                  Search for products, brands and more
                </span>
              </span>
              <kbd className="hidden xl:inline-flex items-center rounded-sm border border-[#EAEAEC] bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#686B78]">
                ⌘K
              </kbd>
            </button>
          </div>

          {/* Right Action Cluster */}
          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            <Tooltip>
              <TooltipTrigger
                render={
                  <button
                    type="button"
                    onClick={() => setStylistOpen(true)}
                    aria-label="Open Smart Look Recommender"
                    className="hidden sm:inline-flex items-center gap-1.5 rounded-sm border border-[#FF3F6C]/30 bg-[#FFF5F7] px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#FF3F6C] transition hover:bg-[#FFE6EC]"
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
                  <button
                    type="button"
                    onClick={() => setFitModalOpen(true)}
                    aria-label={
                      fitProfile
                        ? `Edit fit profile, recommended size ${fitProfile.recommendedSize ?? "M"}`
                        : "Open Size Advisor"
                    }
                    className={`inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-1.5 text-[11px] font-extrabold uppercase tracking-wider transition ${
                      fitProfile
                        ? "border-[#03A685]/40 bg-[#E6F7F3] text-[#03A685] hover:bg-[#D5F3EC]"
                        : "border-[#D4D5D9] bg-white text-[#282C3F] hover:border-[#282C3F]"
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
              className="flex flex-col items-center justify-center gap-0.5 px-1.5 py-1 text-[#282C3F] transition hover:text-[#FF3F6C]"
            >
              <User className="h-4 w-4" />
              <span className="hidden md:block text-[10px] font-bold">
                {user
                  ? user.displayName?.split(" ")[0] || "Profile"
                  : authConfigured
                  ? "Profile"
                  : "Guest"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setWishlistOpen(true)}
              aria-label={`Open wishlist (${wishlist.length} items)`}
              className="relative flex flex-col items-center justify-center gap-0.5 px-1.5 py-1 text-[#282C3F] transition hover:text-[#FF3F6C]"
            >
              <Heart className="h-4 w-4" />
              <span className="hidden md:block text-[10px] font-bold">
                Wishlist
              </span>
              {wishlist.length > 0 && (
                <span className="absolute right-0 top-0 rounded-full bg-[#FF3F6C] px-1.5 text-[9px] font-extrabold text-white tabular-nums">
                  {wishlist.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label={`Open shopping bag (${cartCount} items)`}
              className="relative flex flex-col items-center justify-center gap-0.5 px-1.5 py-1 text-[#282C3F] transition hover:text-[#FF3F6C]"
            >
              <ShoppingBag className="h-4 w-4" />
              <span className="hidden md:block text-[10px] font-bold">Bag</span>
              {cartCount > 0 && (
                <motion.span
                  key={cartCount}
                  initial={{ scale: 0.75 }}
                  animate={{ scale: 1 }}
                  transition={MOTION_TRANSITIONS.snappySpring}
                  className="absolute right-0 top-0 rounded-full bg-[#FF3F6C] px-1.5 text-[9px] font-extrabold text-white tabular-nums"
                >
                  {cartCount}
                </motion.span>
              )}
            </button>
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
              className={`relative flex flex-col items-center gap-0.5 rounded-md px-3 py-1 text-[10px] font-bold transition ${
                item.active ? "text-[#FF3F6C]" : "text-[#535766]"
              }`}
            >
              {item.active && (
                <motion.span
                  layoutId="mobile-nav-pill"
                  transition={MOTION_TRANSITIONS.layout}
                  className="absolute inset-0 -z-10 rounded-md bg-[#FFF0F4]"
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
          className="flex flex-col items-center gap-0.5 rounded-md px-3 py-1 text-[10px] font-bold text-[#03A685]"
        >
          <Ruler className="h-4 w-4" />
          <span>{fitProfile ? `Fit ${fitProfile.recommendedSize}` : "Fit"}</span>
        </button>
      </nav>

      <CommandSearch open={searchOpen} onOpenChange={setSearchOpen} />
    </>
  );
}
