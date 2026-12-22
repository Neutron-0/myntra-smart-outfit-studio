"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import {
  applyInventoryOverrides,
  createEmptyDemoStore,
  decrementInventoryForOrder,
  makeVariantStockKey,
  readDemoStore,
  writeDemoStore,
  type DemoFitFeedback,
  type DemoSavedOutfit,
  type DemoStoreState,
  type InventoryOverridesMap,
} from "@/lib/demo-store";
import { DEV_PREVIEW_CATALOGUE } from "@/lib/dev-preview-catalogue";
import { calculateShippingQuote } from "@/lib/shipping";
import type { FeedbackSkew } from "@/lib/size-advisor";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type {
  CartItem,
  DeliveryMethod,
  FeedbackOutcome,
  FitProfile,
  FitRating,
  Occasion,
  OrderRecord,
  Product,
  SizeCode,
} from "@/lib/types";

export interface OutfitDraft {
  top: Product | null;
  bottom: Product | null;
  footwear: Product | null;
  accessory: Product | null;
}

export interface AuthUser {
  id: string;
  email?: string;
  displayName?: string | null;
}

interface StoreContextValue {
  user: AuthUser | null;
  authConfigured: boolean;
  refreshSession: () => Promise<void>;
  isAuthModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;

  cart: CartItem[];
  addToCart: (
    product: Product,
    selectedSize: SizeCode,
    meta?: { recommendedSize?: FitProfile["recommendedSize"]; fitConfidence?: number }
  ) => void;
  addOutfitToCart: (
    items: Array<{
      product: Product;
      selectedSize: SizeCode;
      recommendedSize?: FitProfile["recommendedSize"];
      fitConfidence?: number;
    }>
  ) => void;
  updateCartQty: (productId: string, selectedSize: SizeCode, delta: number) => void;
  removeFromCart: (productId: string, selectedSize: SizeCode) => void;
  clearCart: () => void;
  isCartOpen: boolean;
  setCartOpen: (open: boolean) => void;

  wishlist: Product[];
  toggleWishlist: (product: Product) => void;
  isWishlisted: (productId: string) => boolean;
  isWishlistOpen: boolean;
  setWishlistOpen: (open: boolean) => void;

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

  savedOutfits: DemoSavedOutfit[];
  saveLocalOutfit: (input: {
    id?: string;
    title: string;
    occasion: Occasion;
    draft: OutfitDraft;
  }) => DemoSavedOutfit;
  deleteLocalOutfit: (id: string) => void;

  demoOrders: OrderRecord[];
  placeDemoOrder: (input: {
    customerName: string;
    customerEmail: string;
    addressSummary: string;
    pincode?: string | null;
    deliveryMethod?: DeliveryMethod;
    couponCode: string | null;
  }) => { ok: true; order: OrderRecord } | { ok: false; error: string };

  inventoryOverrides: InventoryOverridesMap;
  getProductWithLiveStock: (product: Product) => Product;
  getVariantAvailableQty: (product: Product, sizeCode: SizeCode) => number | null;

  demoFeedback: DemoFitFeedback[];
  submitDemoFeedback: (input: {
    orderId: string;
    orderItemId: string;
    productId: string;
    productName: string;
    productBrand: string;
    productCategory: Product["category"];
    selectedSize: SizeCode;
    fitRating: FitRating;
    outcome: FeedbackOutcome;
    returnReason: string;
    comment: string;
  }) => { ok: boolean; error?: string };
  getLocalFeedbackSkew: (productId: string) => FeedbackSkew;

  demoStoreSnapshot: DemoStoreState;

  recentlyViewedIds: string[];
  recordProductView: (productId: string) => void;
  resetDemoData: () => void;

  devPreviewEnabled: boolean;
  setDevPreviewEnabled: (enabled: boolean) => void;

  toast: string | null;
  showToast: (msg: string) => void;
}

const SUPABASE_CONFIGURED_AT_BUILD = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authConfigured, setAuthConfigured] = useState(
    SUPABASE_CONFIGURED_AT_BUILD
  );
  const [isAuthModalOpen, setAuthModalOpen] = useState(false);

  const [storeState, setStoreState] = useState<DemoStoreState>(() =>
    createEmptyDemoStore()
  );
  const [outfitDraft, setOutfitDraft] = useState<OutfitDraft>({
    top: null,
    bottom: null,
    footwear: null,
    accessory: null,
  });

  const [isCartOpen, setCartOpen] = useState(false);
  const [isWishlistOpen, setWishlistOpen] = useState(false);
  const [isFitModalOpen, setFitModalOpen] = useState(false);
  const [isStylistOpen, setStylistOpen] = useState(false);
  const [devPreviewEnabled, setDevPreviewEnabled] = useState(
    !SUPABASE_CONFIGURED_AT_BUILD
  );
  const [toast, setToast] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const refreshSession = useCallback(async () => {
    if (!SUPABASE_CONFIGURED_AT_BUILD) {
      setAuthConfigured(false);
      setDevPreviewEnabled(true);
      setUser(null);
      return;
    }
    try {
      const res = await fetch("/api/auth/session");
      if (res.status === 503) {
        setAuthConfigured(false);
        setDevPreviewEnabled(true);
        setUser(null);
        return;
      }
      setAuthConfigured(true);
      const json = await res.json();
      const payload = json?.success ? json.data : json;
      if (payload?.user) {
        setUser({
          id: payload.user.id,
          email: payload.user.email,
          displayName: payload.profile?.display_name ?? null,
        });
      } else {
        setUser(null);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      const loaded = readDemoStore();
      setStoreState(loaded);
      const byId = new Map(DEV_PREVIEW_CATALOGUE.map((p) => [p.id, p]));
      setOutfitDraft({
        top: loaded.outfitDraftIds.topId
          ? byId.get(loaded.outfitDraftIds.topId) ?? null
          : null,
        bottom: loaded.outfitDraftIds.bottomId
          ? byId.get(loaded.outfitDraftIds.bottomId) ?? null
          : null,
        footwear: loaded.outfitDraftIds.footwearId
          ? byId.get(loaded.outfitDraftIds.footwearId) ?? null
          : null,
        accessory: loaded.outfitDraftIds.accessoryId
          ? byId.get(loaded.outfitDraftIds.accessoryId) ?? null
          : null,
      });
      setHydrated(true);
      void refreshSession();
    });
  }, [refreshSession]);

  useEffect(() => {
    if (!hydrated) return;
    writeDemoStore({
      ...storeState,
      outfitDraftIds: {
        topId: outfitDraft.top?.id ?? null,
        bottomId: outfitDraft.bottom?.id ?? null,
        footwearId: outfitDraft.footwear?.id ?? null,
        accessoryId: outfitDraft.accessory?.id ?? null,
      },
    });
  }, [storeState, outfitDraft, hydrated]);

  const getProductWithLiveStock = useCallback(
    (product: Product): Product =>
      applyInventoryOverrides(product, storeState.inventoryOverrides),
    [storeState.inventoryOverrides]
  );

  const getVariantAvailableQty = useCallback(
    (product: Product, sizeCode: SizeCode): number | null => {
      const live = applyInventoryOverrides(product, storeState.inventoryOverrides);
      const variant = live.variants.find((v) => v.sizeCode === sizeCode);
      if (!variant) return null;
      if (variant.availabilityStatus === "out_of_stock") return 0;
      return typeof variant.stockQty === "number" ? variant.stockQty : null;
    },
    [storeState.inventoryOverrides]
  );

  // When Supabase is configured and user is signed in, sync cart to DB
  useEffect(() => {
    if (!hydrated || !authConfigured || !user) return;
    const syncPayload = storeState.cart
      .map((c) => {
        const variantId =
          c.variantId ??
          c.product.variants?.find((v) => v.sizeCode === c.selectedSize)?.id;
        if (!variantId || c.product.isDemo) return null;
        return {
          productId: c.product.id,
          variantId,
          quantity: c.quantity,
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));

    if (syncPayload.length === 0 && storeState.cart.length > 0) return;

    const timer = setTimeout(() => {
      fetch("/api/cart", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: syncPayload }),
      }).catch(() => {
        // Ignore transient sync errors; local state stays responsive
      });
    }, 400);

    return () => clearTimeout(timer);
  }, [hydrated, authConfigured, user, storeState.cart]);

  // Subscribe to Supabase Realtime product_variants stock updates when configured
  useEffect(() => {
    if (!SUPABASE_CONFIGURED_AT_BUILD || !authConfigured) return;
    try {
      const supabase = createSupabaseBrowserClient();
      const channel = supabase
        .channel("live-stock-updates")
        .on(
          "postgres_changes",
          { event: "UPDATE", schema: "public", table: "product_variants" },
          (payload) => {
            const row = payload.new as {
              product_id?: string;
              size_code?: SizeCode;
              stock_qty?: number | null;
              availability_status?: "in_stock" | "out_of_stock" | "unknown";
            };
            if (!row.product_id || !row.size_code || typeof row.stock_qty !== "number") {
              return;
            }
            const key = makeVariantStockKey(row.product_id, row.size_code);
            setStoreState((prev) => ({
              ...prev,
              inventoryOverrides: {
                ...prev.inventoryOverrides,
                [key]: {
                  stockQty: row.stock_qty as number,
                  availabilityStatus:
                    row.availability_status ??
                    ((row.stock_qty as number) <= 0 ? "out_of_stock" : "in_stock"),
                },
              },
            }));
          }
        )
        .subscribe();

      return () => {
        void supabase.removeChannel(channel);
      };
    } catch {
      // Realtime unavailable — gracefully continue with local/API stock
    }
  }, [authConfigured]);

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
    const liveProduct = applyInventoryOverrides(
      product,
      storeState.inventoryOverrides
    );
    const variant = liveProduct.variants?.find((v) => v.sizeCode === selectedSize);
    if (variant?.availabilityStatus === "out_of_stock" || variant?.stockQty === 0) {
      showToast(`${product.brand} (${selectedSize}) is currently out of stock`);
      return;
    }

    const existing = storeState.cart.find(
      (c) => c.product.id === product.id && c.selectedSize === selectedSize
    );
    const nextQty = (existing?.quantity ?? 0) + 1;
    if (typeof variant?.stockQty === "number" && nextQty > variant.stockQty) {
      showToast(
        `Only ${variant.stockQty} left in stock for ${product.brand} (${selectedSize})`
      );
      return;
    }

    setStoreState((prev) => {
      const prevExisting = prev.cart.find(
        (c) => c.product.id === product.id && c.selectedSize === selectedSize
      );
      const nextCart = prevExisting
        ? prev.cart.map((c) =>
            c.product.id === product.id && c.selectedSize === selectedSize
              ? { ...c, quantity: c.quantity + 1 }
              : c
          )
        : [
            ...prev.cart,
            {
              product: liveProduct,
              variantId: variant?.id,
              selectedSize,
              quantity: 1,
              recommendedSize: meta?.recommendedSize,
              fitConfidence: meta?.fitConfidence,
            },
          ];
      return { ...prev, cart: nextCart };
    });
    showToast(`Added ${product.brand} (${selectedSize}) to bag`);
  };

  const addOutfitToCart: StoreContextValue["addOutfitToCart"] = (items) => {
    if (items.length === 0) return;
    let addedCount = 0;
    let nextCart = [...storeState.cart];
    for (const item of items) {
      const liveProduct = applyInventoryOverrides(
        item.product,
        storeState.inventoryOverrides
      );
      const variant = liveProduct.variants?.find(
        (v) => v.sizeCode === item.selectedSize
      );
      if (
        variant?.availabilityStatus === "out_of_stock" ||
        variant?.stockQty === 0
      ) {
        continue;
      }
      const existing = nextCart.find(
        (c) =>
          c.product.id === item.product.id &&
          c.selectedSize === item.selectedSize
      );
      if (
        typeof variant?.stockQty === "number" &&
        (existing?.quantity ?? 0) + 1 > variant.stockQty
      ) {
        continue;
      }
      addedCount++;
      nextCart = existing
        ? nextCart.map((c) =>
            c.product.id === item.product.id &&
            c.selectedSize === item.selectedSize
              ? { ...c, quantity: c.quantity + 1 }
              : c
          )
        : [
            ...nextCart,
            {
              product: liveProduct,
              variantId: variant?.id,
              selectedSize: item.selectedSize,
              quantity: 1,
              recommendedSize: item.recommendedSize,
              fitConfidence: item.fitConfidence,
            },
          ];
    }
    if (addedCount === 0) {
      showToast("Selected outfit sizes are out of stock or at max quantity");
      return;
    }
    setStoreState((prev) => ({ ...prev, cart: nextCart }));
    showToast(
      `Added ${addedCount} ${addedCount === 1 ? "item" : "items"} from outfit to bag`
    );
  };

  const updateCartQty = (
    productId: string,
    selectedSize: SizeCode,
    delta: number
  ) => {
    if (delta > 0) {
      const current = storeState.cart.find(
        (c) => c.product.id === productId && c.selectedSize === selectedSize
      );
      if (current) {
        const live = applyInventoryOverrides(
          current.product,
          storeState.inventoryOverrides
        );
        const variant = live.variants.find((v) => v.sizeCode === selectedSize);
        if (
          typeof variant?.stockQty === "number" &&
          current.quantity + delta > variant.stockQty
        ) {
          showToast(`Only ${variant.stockQty} available in size ${selectedSize}`);
          return;
        }
      }
    }
    setStoreState((prev) => ({
      ...prev,
      cart: prev.cart
        .map((c) =>
          c.product.id === productId && c.selectedSize === selectedSize
            ? { ...c, quantity: c.quantity + delta }
            : c
        )
        .filter((c) => c.quantity > 0),
    }));
  };

  const removeFromCart = (productId: string, selectedSize: SizeCode) => {
    setStoreState((prev) => ({
      ...prev,
      cart: prev.cart.filter(
        (c) => !(c.product.id === productId && c.selectedSize === selectedSize)
      ),
    }));
  };

  const clearCart = () => {
    setStoreState((prev) => ({ ...prev, cart: [] }));
  };

  const toggleWishlist = (product: Product) => {
    const exists = storeState.wishlist.some((p) => p.id === product.id);
    setStoreState((prev) => ({
      ...prev,
      wishlist: exists
        ? prev.wishlist.filter((p) => p.id !== product.id)
        : [product, ...prev.wishlist],
    }));
    showToast(
      exists
        ? `Removed ${product.name} from wishlist`
        : `Saved ${product.name} to wishlist`
    );
  };

  const isWishlisted = (productId: string) =>
    storeState.wishlist.some((p) => p.id === productId);

  const setFitProfile = (profile: FitProfile | null) => {
    setStoreState((prev) => ({ ...prev, fitProfile: profile }));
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

  const saveLocalOutfit: StoreContextValue["saveLocalOutfit"] = ({
    id,
    title,
    occasion,
    draft,
  }) => {
    const now = new Date().toISOString();
    const existing = id
      ? storeState.savedOutfits.find((o) => o.id === id)
      : undefined;

    const record: DemoSavedOutfit = existing
      ? {
          ...existing,
          title,
          occasion,
          topId: draft.top?.id ?? null,
          bottomId: draft.bottom?.id ?? null,
          footwearId: draft.footwear?.id ?? null,
          accessoryId: draft.accessory?.id ?? null,
          savesCount: existing.savesCount + 1,
          updatedAt: now,
        }
      : {
          id: `demo-outfit-${Date.now()}`,
          shareCode: `LOCAL-${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
          title,
          occasion,
          topId: draft.top?.id ?? null,
          bottomId: draft.bottom?.id ?? null,
          footwearId: draft.footwear?.id ?? null,
          accessoryId: draft.accessory?.id ?? null,
          savesCount: 1,
          createdAt: now,
          updatedAt: now,
        };

    setStoreState((prev) => ({
      ...prev,
      savedOutfits: existing
        ? prev.savedOutfits.map((o) => (o.id === record.id ? record : o))
        : [record, ...prev.savedOutfits],
    }));

    return record;
  };

  const deleteLocalOutfit = (id: string) => {
    setStoreState((prev) => ({
      ...prev,
      savedOutfits: prev.savedOutfits.filter((o) => o.id !== id),
    }));
    showToast("Removed saved look from local browser storage");
  };

  const placeDemoOrder: StoreContextValue["placeDemoOrder"] = ({
    customerName,
    customerEmail,
    addressSummary,
    pincode,
    deliveryMethod = "standard",
    couponCode,
  }) => {
    const stockResult = decrementInventoryForOrder(
      storeState.inventoryOverrides,
      storeState.cart
    );
    if (!stockResult.ok) {
      return { ok: false, error: stockResult.error };
    }

    const subtotalPaise = storeState.cart.reduce(
      (sum, item) => sum + item.product.pricePaise * item.quantity,
      0
    );
    const normCoupon = couponCode ? couponCode.trim().toUpperCase() : null;
    if (normCoupon && normCoupon !== "OUTFIT15" && normCoupon !== "MYNTRA10") {
      return {
        ok: false,
        error: `Invalid coupon code: ${normCoupon}. Try OUTFIT15 or MYNTRA10.`,
      };
    }
    const discountPaise =
      normCoupon === "OUTFIT15"
        ? Math.round(subtotalPaise * 0.15)
        : normCoupon === "MYNTRA10"
        ? Math.round(subtotalPaise * 0.1)
        : 0;
    const shippingQuote = pincode
      ? calculateShippingQuote({ pincode, subtotalPaise, deliveryMethod })
      : null;
    if (shippingQuote && !shippingQuote.serviceable) {
      return { ok: false, error: shippingQuote.note };
    }
    const shippingPaise = shippingQuote
      ? shippingQuote.shippingPaise
      : deliveryMethod === "express"
      ? 14900
      : subtotalPaise >= 149900
      ? 0
      : 7900;
    const totalPaise = Math.max(0, subtotalPaise - discountPaise) + shippingPaise;
    const orderId = `demo-ord-${Date.now()}`;
    const orderNumber = `DEMO-${Math.floor(1000 + Math.random() * 9000)}`;

    const order: OrderRecord = {
      id: orderId,
      orderNumber,
      customerName,
      customerEmail,
      addressSummary,
      pincode: pincode ?? null,
      deliveryMethod,
      shippingPaise,
      shipping: Math.round(shippingPaise / 100),
      couponCode: discountPaise > 0 ? normCoupon : null,
      subtotalPaise,
      discountPaise,
      totalPaise,
      subtotal: Math.round(subtotalPaise / 100),
      discount: Math.round(discountPaise / 100),
      total: Math.round(totalPaise / 100),
      status: "Reserved (Pay on Myntra)",
      isSimulation: true,
      createdAt: new Date().toISOString(),
      items: storeState.cart.map((c, idx) => ({
        id: `${orderId}-item-${idx}`,
        orderId,
        productId: c.product.id,
        variantId: c.variantId ?? `${c.product.id}-${c.selectedSize}`,
        productName: c.product.name,
        productBrand: c.product.brand,
        productCategory: c.product.category,
        productColorHex: c.product.colorHex,
        productImageUrl: c.product.imageUrl,
        selectedSize: c.selectedSize,
        quantity: c.quantity,
        unitPricePaise: c.product.pricePaise,
        unitPrice: c.product.price,
        recommendedSize: c.recommendedSize ?? null,
        fitConfidence: c.fitConfidence ?? null,
        feedbackSubmitted: false,
      })),
    };

    setStoreState((prev) => ({
      ...prev,
      orders: [order, ...prev.orders],
      inventoryOverrides: stockResult.nextOverrides,
      cart: [],
    }));
    return { ok: true, order };
  };

  const submitDemoFeedback: StoreContextValue["submitDemoFeedback"] = (input) => {
    const duplicate = storeState.feedback.some(
      (f) => f.orderItemId === input.orderItemId
    );
    if (duplicate) {
      return { ok: false, error: "Feedback already submitted for this item." };
    }

    const fb: DemoFitFeedback = {
      id: `demo-fb-${Date.now()}`,
      ...input,
      createdAt: new Date().toISOString(),
    };

    setStoreState((prev) => ({
      ...prev,
      feedback: [fb, ...prev.feedback],
      orders: prev.orders.map((o) =>
        o.id === input.orderId
          ? {
              ...o,
              items: o.items.map((it) =>
                it.id === input.orderItemId
                  ? { ...it, feedbackSubmitted: true }
                  : it
              ),
            }
          : o
      ),
    }));

    return { ok: true };
  };

  const getLocalFeedbackSkew = (productId: string): FeedbackSkew => {
    const rows = storeState.feedback.filter((f) => f.productId === productId);
    let runsSmallCount = 0;
    let runsLargeCount = 0;
    for (const r of rows) {
      if (r.fitRating === "Runs Small" || r.fitRating === "Too Short") {
        runsSmallCount++;
      } else if (r.fitRating === "Runs Large" || r.fitRating === "Too Long") {
        runsLargeCount++;
      }
    }
    return { runsSmallCount, runsLargeCount, totalCount: rows.length };
  };

  const recordProductView = (productId: string) => {
    setStoreState((prev) => {
      const next = [
        productId,
        ...prev.recentlyViewedIds.filter((id) => id !== productId),
      ].slice(0, 6);
      return { ...prev, recentlyViewedIds: next };
    });
  };

  const resetDemoData = () => {
    const empty = createEmptyDemoStore();
    setStoreState(empty);
    clearOutfitDraft();
    writeDemoStore(empty);
    showToast("Demo data reset to clean empty state");
  };

  return (
    <StoreContext.Provider
      value={{
        user,
        authConfigured,
        refreshSession,
        isAuthModalOpen,
        setAuthModalOpen,
        cart: storeState.cart,
        addToCart,
        addOutfitToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        isCartOpen,
        setCartOpen,
        wishlist: storeState.wishlist,
        toggleWishlist,
        isWishlisted,
        isWishlistOpen,
        setWishlistOpen,
        fitProfile: storeState.fitProfile,
        setFitProfile,
        isFitModalOpen,
        setFitModalOpen,
        isStylistOpen,
        setStylistOpen,
        outfitDraft,
        setOutfitSlot,
        setFullOutfitDraft,
        clearOutfitDraft,
        savedOutfits: storeState.savedOutfits,
        saveLocalOutfit,
        deleteLocalOutfit,
        demoOrders: storeState.orders,
        placeDemoOrder,
        inventoryOverrides: storeState.inventoryOverrides,
        getProductWithLiveStock,
        getVariantAvailableQty,
        demoFeedback: storeState.feedback,
        submitDemoFeedback,
        getLocalFeedbackSkew,
        demoStoreSnapshot: storeState,
        recentlyViewedIds: storeState.recentlyViewedIds,
        recordProductView,
        resetDemoData,
        devPreviewEnabled,
        setDevPreviewEnabled,
        toast,
        showToast,
      }}
    >
      {children}
      <div aria-live="polite" className="sr-only">
        {toast ?? ""}
      </div>
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 left-5 z-50 rounded-lg bg-[#282C3F] px-4 py-3 text-sm font-medium text-white shadow-xl"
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
