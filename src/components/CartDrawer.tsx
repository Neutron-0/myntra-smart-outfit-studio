"use client";

import React, { useId, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Minus,
  Plus,
  ShoppingBag,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import { NativeDialog } from "./NativeDialog";
import { useStore } from "@/context/StoreContext";
import { calculateSizeRecommendation } from "@/lib/size-advisor";

export function CartDrawer() {
  const router = useRouter();
  const {
    user,
    authConfigured,
    cart,
    isCartOpen,
    setCartOpen,
    updateCartQty,
    removeFromCart,
    clearCart,
    fitProfile,
    getLocalFeedbackSkew,
    placeDemoOrder,
    showToast,
  } = useStore();

  const titleId = useId();
  const couponId = useId();
  const nameId = useId();
  const emailId = useId();
  const addrId = useId();

  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState(user?.email ?? "");
  const [addressSummary, setAddressSummary] = useState("");
  const [couponCode, setCouponCode] = useState("");
  const [placing, setPlacing] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [placedOrderNumber, setPlacedOrderNumber] = useState<string | null>(
    null
  );

  const subtotal = cart.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0
  );
  const normalizedCoupon = couponCode.trim().toUpperCase();
  const discount =
    normalizedCoupon === "OUTFIT15"
      ? Math.round(subtotal * 0.15)
      : normalizedCoupon === "MYNTRA10"
      ? Math.round(subtotal * 0.1)
      : 0;
  const total = Math.max(0, subtotal - discount);

  const isLocalDemoMode = !authConfigured || !user || cart.some((c) => c.product.isDemo);

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;
    setCheckoutError(null);
    setPlacing(true);
    try {
      if (isLocalDemoMode) {
        const order = placeDemoOrder({
          customerName,
          customerEmail: customerEmail || "demo@myntra-studio.local",
          addressSummary,
          couponCode: normalizedCoupon || null,
        });
        setPlacedOrderNumber(order.orderNumber);
        showToast(`Local demo order ${order.orderNumber} saved in browser`);
        return;
      }

      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          customerEmail: customerEmail || user?.email || "",
          addressSummary,
          couponCode: normalizedCoupon || null,
          items: cart.map((c) => {
            const liveAdvice =
              fitProfile && c.product.category !== "Accessories"
                ? calculateSizeRecommendation(
                    fitProfile,
                    c.product.garmentFit,
                    getLocalFeedbackSkew(c.product.id),
                    c.product.variants
                  )
                : null;
            return {
              productId: c.product.id,
              variantId:
                c.variantId ??
                c.product.variants?.find((v) => v.sizeCode === c.selectedSize)
                  ?.id ??
                "",
              quantity: c.quantity,
              recommendedSize:
                liveAdvice?.recommendedSize ?? c.recommendedSize ?? null,
              fitConfidence:
                liveAdvice?.confidencePct ?? c.fitConfidence ?? null,
            };
          }),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCheckoutError(data.error || "Unable to complete checkout.");
        return;
      }
      setPlacedOrderNumber(data.order?.orderNumber ?? "CONFIRMED");
      clearCart();
      showToast(`Simulation order placed!`);
    } catch {
      setCheckoutError("Network error during checkout.");
    } finally {
      setPlacing(false);
    }
  };

  return (
    <NativeDialog
      open={isCartOpen}
      onClose={() => {
        setPlacedOrderNumber(null);
        setCartOpen(false);
      }}
      ariaLabelledBy={titleId}
      variant="drawer-right"
      className="h-full w-full max-w-md"
    >
      <div className="flex h-full w-full flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#EAEAEC] px-5 py-4">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-[#FF3F6C]" />
            <h1 id={titleId} className="text-base font-extrabold text-[#282C3F]">
              Shopping Bag ({cart.reduce((s, i) => s + i.quantity, 0)})
            </h1>
          </div>
          <button
            type="button"
            onClick={() => {
              setPlacedOrderNumber(null);
              setCartOpen(false);
            }}
            aria-label="Close shopping bag"
            className="rounded-lg p-1.5 text-[#535766] hover:bg-[#F5F5F6]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {placedOrderNumber ? (
            <div className="rounded-2xl border border-[#03A685]/30 bg-[#E6F7F3] p-6 text-center">
              <CheckCircle2 className="mx-auto h-12 w-12 text-[#03A685]" />
              <h2 className="mt-3 text-lg font-extrabold text-[#282C3F]">
                Mock Order Confirmed
              </h2>
              <p className="mt-1 text-xs font-semibold text-[#535766]">
                Order ID: <span className="font-mono">{placedOrderNumber}</span>
              </p>
              <p className="mt-2 text-xs text-[#535766]">
                Local demo simulation — stored in this browser. Submit fit
                feedback in Orders to update Store Insights.
              </p>
              <button
                type="button"
                onClick={() => {
                  setPlacedOrderNumber(null);
                  setCartOpen(false);
                  router.push("/orders");
                }}
                className="mt-4 w-full rounded-lg bg-[#FF3F6C] py-2.5 text-xs font-extrabold uppercase tracking-wider text-white hover:bg-[#E62E5A]"
              >
                Go to Orders &amp; Fit Feedback
              </button>
            </div>
          ) : cart.length === 0 ? (
            <div className="py-16 text-center">
              <ShoppingBag className="mx-auto h-12 w-12 text-[#D4D5D9]" />
              <p className="mt-3 text-sm font-bold text-[#282C3F]">
                Your shopping bag is empty
              </p>
              <p className="mt-1 text-xs text-[#686B78]">
                Add products from the Catalog or assemble a look in the Lookbook.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {cart.map((item) => {
                const liveAdvice =
                  fitProfile && item.product.category !== "Accessories"
                    ? calculateSizeRecommendation(
                        fitProfile,
                        item.product.garmentFit,
                        getLocalFeedbackSkew(item.product.id),
                        item.product.variants
                      )
                    : null;
                const displayConfidence =
                  liveAdvice?.confidencePct ?? item.fitConfidence;

                return (
                  <div
                    key={`${item.product.id}-${item.selectedSize}`}
                    className="flex gap-3 rounded-xl border border-[#EAEAEC] p-3"
                  >
                    <img
                      src={item.product.imageUrl}
                      alt={item.product.name}
                      className="h-20 w-16 rounded-lg bg-[#F5F5F6] object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-[11px] font-extrabold uppercase text-[#686B78]">
                            {item.product.brand}
                          </p>
                          <p className="truncate text-sm font-bold text-[#282C3F]">
                            {item.product.name}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            removeFromCart(item.product.id, item.selectedSize)
                          }
                          aria-label={`Remove ${item.product.name}`}
                          className="text-[#686B78] hover:text-[#FF3F6C]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                        <span className="rounded bg-[#F5F5F6] px-2 py-0.5 font-bold text-[#282C3F]">
                          Size: {item.selectedSize}
                        </span>
                        {displayConfidence && (
                          <span className="rounded bg-[#E6F7F3] px-2 py-0.5 text-[11px] font-bold text-[#03A685]">
                            {displayConfidence}% Fit Match
                          </span>
                        )}
                      </div>

                      <div className="mt-2 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              updateCartQty(
                                item.product.id,
                                item.selectedSize,
                                -1
                              )
                            }
                            aria-label={`Decrease quantity of ${item.product.name}`}
                            className="rounded border border-[#D4D5D9] p-1 hover:bg-[#F5F5F6]"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="text-xs font-bold tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateCartQty(item.product.id, item.selectedSize, 1)
                            }
                            aria-label={`Increase quantity of ${item.product.name}`}
                            className="rounded border border-[#D4D5D9] p-1 hover:bg-[#F5F5F6]"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                        <span className="text-sm font-extrabold tabular-nums text-[#282C3F]">
                          ₹
                          {(item.product.price * item.quantity).toLocaleString(
                            "en-IN"
                          )}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}

              <form
                onSubmit={handleCheckout}
                className="space-y-3 border-t border-[#EAEAEC] pt-4"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#535766]">
                    Mock Checkout (Simulation)
                  </h2>
                  <span className="rounded bg-[#F5F5F6] px-2 py-0.5 text-[10px] font-bold text-[#686B78]">
                    {isLocalDemoMode ? "Browser Demo" : "Connected"}
                  </span>
                </div>

                {checkoutError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] p-2.5 text-xs font-semibold text-[#991B1B]"
                  >
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{checkoutError}</span>
                  </div>
                )}

                <div>
                  <label
                    htmlFor={couponId}
                    className="block text-[11px] font-bold uppercase text-[#535766]"
                  >
                    Promo Code (OUTFIT15 or MYNTRA10)
                  </label>
                  <div className="mt-1 flex items-center gap-2 rounded-lg border border-dashed border-[#FF3F6C]/50 bg-[#FFF5F7] px-3 py-2">
                    <Tag className="h-4 w-4 text-[#FF3F6C]" aria-hidden="true" />
                    <input
                      id={couponId}
                      type="text"
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value)}
                      placeholder="Optional coupon code"
                      className="w-full bg-transparent text-xs font-bold uppercase text-[#282C3F] focus:outline-none"
                    />
                    {discount > 0 && (
                      <span className="shrink-0 whitespace-nowrap text-[11px] font-extrabold tabular-nums text-[#03A685]">
                        -₹{discount.toLocaleString("en-IN")}
                      </span>
                    )}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor={nameId}
                    className="block text-[11px] font-bold uppercase text-[#535766]"
                  >
                    Recipient Name
                  </label>
                  <input
                    id={nameId}
                    type="text"
                    autoComplete="name"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    required
                    minLength={2}
                    className="mt-1 w-full rounded-lg border border-[#D4D5D9] px-3 py-2 text-xs font-medium"
                  />
                </div>

                <div>
                  <label
                    htmlFor={emailId}
                    className="block text-[11px] font-bold uppercase text-[#535766]"
                  >
                    Email Address
                  </label>
                  <input
                    id={emailId}
                    type="email"
                    autoComplete="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    required
                    className="mt-1 w-full rounded-lg border border-[#D4D5D9] px-3 py-2 text-xs font-medium"
                  />
                </div>

                <div>
                  <label
                    htmlFor={addrId}
                    className="block text-[11px] font-bold uppercase text-[#535766]"
                  >
                    Delivery Address
                  </label>
                  <textarea
                    id={addrId}
                    rows={2}
                    autoComplete="street-address"
                    value={addressSummary}
                    onChange={(e) => setAddressSummary(e.target.value)}
                    required
                    minLength={5}
                    className="mt-1 w-full rounded-lg border border-[#D4D5D9] px-3 py-2 text-xs font-medium"
                  />
                </div>

                <div className="space-y-1 rounded-xl bg-[#F5F5F6] p-3 text-xs tabular-nums">
                  <div className="flex justify-between text-[#535766]">
                    <span>Bag Total</span>
                    <span>₹{subtotal.toLocaleString("en-IN")}</span>
                  </div>
                  <div className="flex justify-between font-semibold text-[#03A685]">
                    <span>Coupon Discount</span>
                    <span>-₹{discount.toLocaleString("en-IN")}</span>
                  </div>
                  <div className="flex justify-between border-t border-[#EAEAEC] pt-1.5 text-sm font-extrabold text-[#282C3F]">
                    <span>Simulation Total</span>
                    <span>₹{total.toLocaleString("en-IN")}</span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={placing}
                  className="w-full rounded-lg bg-[#FF3F6C] py-3 text-xs font-extrabold uppercase tracking-wider text-white transition hover:bg-[#E62E5A] disabled:opacity-60"
                >
                  {placing
                    ? "Placing Order..."
                    : `Place Simulation Order · ₹${total.toLocaleString("en-IN")}`}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </NativeDialog>
  );
}
