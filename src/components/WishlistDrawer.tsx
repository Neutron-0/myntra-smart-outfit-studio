"use client";

import React from "react";
import { AnimatePresence, motion } from "motion/react";
import { Heart, ShoppingBag, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useStore } from "@/context/StoreContext";
import { listItemVariants } from "@/lib/motion/presets";

export function WishlistDrawer() {
  const {
    wishlist,
    toggleWishlist,
    isWishlistOpen,
    setWishlistOpen,
    addToCart,
    fitProfile,
    getProductWithLiveStock,
  } = useStore();

  return (
    <Sheet open={isWishlistOpen} onOpenChange={setWishlistOpen}>
      <SheetContent side="right" className="w-full max-w-md bg-white p-0">
        <SheetHeader className="border-b border-[#EAEAEC] px-5 py-4 text-left">
          <SheetTitle className="flex items-center gap-2 text-base font-extrabold text-[#282C3F]">
            <Heart className="h-5 w-5 text-[#FF3F6C]" />
            <span>Wishlist ({wishlist.length})</span>
          </SheetTitle>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto p-5">
          {wishlist.length === 0 ? (
            <div className="py-16 text-center">
              <Heart className="mx-auto h-10 w-10 text-[#D4D5D9]" />
              <p className="mt-3 text-sm font-bold text-[#282C3F]">
                Your wishlist is empty
              </p>
              <p className="mt-1 text-xs text-[#686B78]">
                Tap the heart icon on any product to save it for later.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <AnimatePresence initial={false}>
                {wishlist.map((item) => {
                  const liveItem = getProductWithLiveStock(item);
                  const isAllOos = liveItem.sizes.length === 0;
                  const defaultSize = liveItem.sizes.includes("Free Size")
                    ? "Free Size"
                    : fitProfile?.recommendedSize &&
                      liveItem.sizes.includes(fitProfile.recommendedSize)
                    ? fitProfile.recommendedSize
                    : liveItem.sizes[0] ?? "M";

                  return (
                    <motion.div
                      key={item.id}
                      layout="position"
                      variants={listItemVariants}
                      initial="initial"
                      animate="animate"
                      exit="exit"
                      className="flex gap-3 rounded-xl border border-[#EAEAEC] bg-white p-3"
                    >
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        className="h-20 w-16 rounded-lg bg-[#F5F5F6] object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-[11px] font-extrabold uppercase text-[#686B78]">
                              {item.brand}
                            </p>
                            <p className="truncate text-sm font-bold text-[#282C3F]">
                              {item.name}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => toggleWishlist(item)}
                            aria-label={`Remove ${item.name} from wishlist`}
                            className="text-[#686B78] hover:text-[#FF3F6C]"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                        <p className="mt-1 text-sm font-extrabold tabular-nums text-[#282C3F]">
                          ₹{item.price.toLocaleString("en-IN")}
                        </p>
                        <Button
                          type="button"
                          size="xs"
                          variant="ghost"
                          disabled={isAllOos}
                          onClick={() => addToCart(liveItem, defaultSize)}
                          className="mt-2 bg-[#FFF0F4] text-xs font-extrabold text-[#FF3F6C] hover:bg-[#FFE0E8] hover:text-[#FF3F6C] disabled:opacity-50"
                        >
                          <ShoppingBag className="h-3.5 w-3.5" />
                          {isAllOos ? "Out of Stock" : `Move to Bag (${defaultSize})`}
                        </Button>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
