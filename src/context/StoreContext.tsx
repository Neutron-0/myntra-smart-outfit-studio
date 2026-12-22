"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import type {
  CartItem,
  FitProfile,
  Product,
  SizeCode,
} from "@/lib/types";

export interface OutfitDraft {
  top: Product | null;
  bottom: Product | null;
  footwear: Product | null;
  accessory: Product | null;
}

interface StoreContextValue {
  cart: CartItem[];
  addToCart: (
    product: Product,
    selectedSize: SizeCode,
    meta?: { recommendedSize?: FitProfile["recommendedSize"]; fitConfidence?: number }
  ) => void;
  updateCartQty: (productId: string, selectedSize: SizeCode, delta: number) => void;
  removeFromCart: (productId: string, selectedSize: SizeCode) => void;
  clearCart: () => void;
  isCartOpen: boolean;
  setCartOpen: (open: boolean) => void;

  fitProfile: FitProfile | null;
  setFitProfile: (profile: FitProfile | null) => void;
  isFitModalOpen: boolean;
  setFitModalOpen: (open: boolean) => void;

  isStylistOpen: boolean;
  setStylistOpen: (open: boolean) => void;

  outfitDraft: OutfitDraft;
  setOutfitSlot: (slot: keyof OutfitDraft, product: Product | null) => void;
  setFullOutfitDraft: (draft: OutfitDraft) => void;
  clearOutfitDraft: () => void;

  toast: string | null;
  showToast: (msg: string) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const CART_KEY = "myntra_smart_cart_v1";
const FIT_KEY = "myntra_fit_profile_v1";
const OUTFIT_KEY = "myntra_outfit_draft_v1";

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [fitProfile, setFitProfileState] = useState<FitProfile | null>(null);
  const [outfitDraft, setOutfitDraft] = useState<OutfitDraft>({
    top: null,
    bottom: null,
    footwear: null,
    accessory: null,
  });

  const [isCartOpen, setCartOpen] = useState(false);
  const [isFitModalOpen, setFitModalOpen] = useState(false);
  const [isStylistOpen, setStylistOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    queueMicrotask(() => {
      try {
        const savedCart = localStorage.getItem(CART_KEY);
        if (savedCart) setCart(JSON.parse(savedCart));
        const savedFit = localStorage.getItem(FIT_KEY);
        if (savedFit) setFitProfileState(JSON.parse(savedFit));
        const savedOutfit = localStorage.getItem(OUTFIT_KEY);
        if (savedOutfit) setOutfitDraft(JSON.parse(savedOutfit));
      } catch {
        // ignore storage errors
      }
      setHydrated(true);
    });
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      if (fitProfile) {
        localStorage.setItem(FIT_KEY, JSON.stringify(fitProfile));
      } else {
        localStorage.removeItem(FIT_KEY);
      }
    } catch {
      // ignore
    }
  }, [fitProfile, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(OUTFIT_KEY, JSON.stringify(outfitDraft));
    } catch {
      // ignore
    }
  }, [outfitDraft, hydrated]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const addToCart: StoreContextValue["addToCart"] = (
    product,
    selectedSize,
    meta
  ) => {
    setCart((prev) => {
      const existing = prev.find(
        (c) => c.product.id === product.id && c.selectedSize === selectedSize
      );
      if (existing) {
        return prev.map((c) =>
          c.product.id === product.id && c.selectedSize === selectedSize
            ? { ...c, quantity: c.quantity + 1 }
            : c
        );
      }
      const variant = product.variants?.find((v) => v.sizeCode === selectedSize);
      return [
        ...prev,
        {
          product,
          variantId: variant?.id,
          selectedSize,
          quantity: 1,
          recommendedSize: meta?.recommendedSize,
          fitConfidence: meta?.fitConfidence,
        },
      ];
    });
    showToast(`Added ${product.brand} (${selectedSize}) to bag`);
  };

  const updateCartQty = (
    productId: string,
    selectedSize: SizeCode,
    delta: number
  ) => {
    setCart((prev) =>
      prev
        .map((c) =>
          c.product.id === productId && c.selectedSize === selectedSize
            ? { ...c, quantity: c.quantity + delta }
            : c
        )
        .filter((c) => c.quantity > 0)
    );
  };

  const removeFromCart = (productId: string, selectedSize: SizeCode) => {
    setCart((prev) =>
      prev.filter(
        (c) => !(c.product.id === productId && c.selectedSize === selectedSize)
      )
    );
  };

  const clearCart = () => setCart([]);

  const setFitProfile = (profile: FitProfile | null) => {
    setFitProfileState(profile);
  };

  const setOutfitSlot = (slot: keyof OutfitDraft, product: Product | null) => {
    setOutfitDraft((prev) => ({ ...prev, [slot]: product }));
  };

  const setFullOutfitDraft = (draft: OutfitDraft) => {
    setOutfitDraft(draft);
  };

  const clearOutfitDraft = () => {
    setOutfitDraft({
      top: null,
      bottom: null,
      footwear: null,
      accessory: null,
    });
  };

  return (
    <StoreContext.Provider
      value={{
        cart,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        isCartOpen,
        setCartOpen,
        fitProfile,
        setFitProfile,
        isFitModalOpen,
        setFitModalOpen,
        isStylistOpen,
        setStylistOpen,
        outfitDraft,
        setOutfitSlot,
        setFullOutfitDraft,
        clearOutfitDraft,
        toast,
        showToast,
      }}
    >
      {children}
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 left-5 z-50 rounded-lg bg-[#282C3F] px-4 py-3 text-sm font-medium text-white shadow-xl border border-white/10"
        >
          {toast}
        </div>
      )}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error("useStore must be used inside StoreProvider");
  }
  return ctx;
}
