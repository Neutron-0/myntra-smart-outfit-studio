"use client";

import React, { useId } from "react";
import { Heart, ShoppingBag, Trash2, X } from "lucide-react";
import { NativeDialog } from "./NativeDialog";
import { useStore } from "@/context/StoreContext";

export function WishlistDrawer() {
  const {
    wishlist,
    toggleWishlist,
    isWishlistOpen,
    setWishlistOpen,
    addToCart,
    fitProfile,
  } = useStore();
  const titleId = useId();

  return (
    <NativeDialog
      open={isWishlistOpen}
      onClose={() => setWishlistOpen(false)}
      ariaLabelledBy={titleId}
      variant="drawer-right"
      className="h-full w-full max-w-md"
    >
      <div className="flex h-full w-full flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#EAEAEC] px-5 py-4">
          <div className="flex items-center gap-2">
            <Heart className="h-5 w-5 text-[#FF3F6C]" />
            <h1 id={titleId} className="text-base font-extrabold text-[#282C3F]">
              Wishlist ({wishlist.length})
            </h1>
          </div>
          <button
            type="button"
            onClick={() => setWishlistOpen(false)}
            aria-label="Close wishlist"
            className="rounded-lg p-1.5 text-[#535766] hover:bg-[#F5F5F6]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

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
              {wishlist.map((item) => {
                const defaultSize = item.sizes.includes("Free Size")
                  ? "Free Size"
                  : fitProfile?.recommendedSize &&
                    item.sizes.includes(fitProfile.recommendedSize)
                  ? fitProfile.recommendedSize
                  : item.sizes[0] ?? "M";

                return (
                  <div
                    key={item.id}
                    className="flex gap-3 rounded-xl border border-[#EAEAEC] p-3"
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
                      <button
                        type="button"
                        onClick={() => addToCart(item, defaultSize)}
                        className="mt-2 inline-flex items-center gap-1.5 rounded-md bg-[#FFF0F4] px-3 py-1.5 text-xs font-extrabold text-[#FF3F6C] hover:bg-[#FFE0E8]"
                      >
                        <ShoppingBag className="h-3.5 w-3.5" />
                        Move to Bag ({defaultSize})
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </NativeDialog>
  );
}
