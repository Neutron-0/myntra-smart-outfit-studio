"use client";

import React, { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertCircle,
  CheckCircle2,
  Minus,
  Plus,
  ShoppingBag,
  Tag,
  Trash2,
} from "lucide-react";
import { AnimatedValue } from "@/components/motion/MotionPrimitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { useStore } from "@/context/StoreContext";
import { listItemVariants } from "@/lib/motion/presets";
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

  const isLocalDemoMode =
    !authConfigured || !user || cart.some((c) => c.product.isDemo);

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
    <Sheet
      open={isCartOpen}
      onOpenChange={(open) => {
        if (!open) setPlacedOrderNumber(null);
        setCartOpen(open);
      }}
    >
      <SheetContent side="right" className="w-full max-w-md bg-white p-0">
        <SheetHeader className="border-b border-[#EAEAEC] px-5 py-4 text-left">
          <SheetTitle className="flex items-center gap-2 text-base font-extrabold text-[#282C3F]">
            <ShoppingBag className="h-5 w-5 text-[#FF3F6C]" />
            <span>
              Shopping Bag ({cart.reduce((s, i) => s + i.quantity, 0)})
            </span>
          </SheetTitle>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto p-5">
          {placedOrderNumber ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              className="rounded-2xl border border-[#03A685]/30 bg-[#E6F7F3] p-6 text-center"
            >
              <CheckCircle2 className="mx-auto h-12 w-12 text-[#03A685]" />
              <h2 className="mt-3 text-lg font-extrabold text-[#282C3F]">
                Mock Order Confirmed
              </h2>
              <p className="mt-1 text-xs font-semibold text-[#535766]">
                Order ID: <span className="font-mono">{placedOrderNumber}</span>
              </p>
              <p className="mt-2 text-xs text-[#535766]">
                Demo Checkout — No real payment is processed. Submit fit
                feedback in Orders to update Store Insights.
              </p>
              <Button
                type="button"
                onClick={() => {
                  setPlacedOrderNumber(null);
                  setCartOpen(false);
                  router.push("/orders");
                }}
                className="mt-4 w-full bg-[#FF3F6C] text-xs font-extrabold uppercase tracking-wider text-white hover:bg-[#E62E5A]"
              >
                Go to Orders &amp; Fit Feedback
              </Button>
            </motion.div>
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
              <AnimatePresence initial={false}>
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
                    <motion.div
                      key={`${item.product.id}-${item.selectedSize}`}
                      layout="position"
                      variants={listItemVariants}
                      initial="initial"
                      animate="animate"
                      exit="exit"
                      className="flex gap-3 rounded-xl border border-[#EAEAEC] bg-white p-3"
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
                          <Badge variant="secondary" className="text-[11px]">
                            Size: {item.selectedSize}
                          </Badge>
                          {displayConfidence && (
                            <Badge className="bg-[#E6F7F3] text-[11px] font-bold text-[#03A685]">
                              {displayConfidence}% Fit Match
                            </Badge>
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
                                updateCartQty(
                                  item.product.id,
                                  item.selectedSize,
                                  1
                                )
                              }
                              aria-label={`Increase quantity of ${item.product.name}`}
                              className="rounded border border-[#D4D5D9] p-1 hover:bg-[#F5F5F6]"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                          <AnimatedValue
                            valueKey={item.product.price * item.quantity}
                            className="text-sm font-extrabold tabular-nums text-[#282C3F]"
                          >
                            ₹
                            {(item.product.price * item.quantity).toLocaleString(
                              "en-IN"
                            )}
                          </AnimatedValue>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>

              <form
                onSubmit={handleCheckout}
                className="space-y-3 border-t border-[#EAEAEC] pt-4"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#535766]">
                    Demo Checkout — No real payment is processed
                  </h2>
                  <Badge variant="secondary" className="text-[10px]">
                    {isLocalDemoMode ? "Browser Demo" : "Connected"}
                  </Badge>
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
                  <Label
                    htmlFor={couponId}
                    className="text-[11px] font-bold uppercase text-[#535766]"
                  >
                    Promo Code (OUTFIT15 or MYNTRA10)
                  </Label>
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
                  <Label
                    htmlFor={nameId}
                    className="text-[11px] font-bold uppercase text-[#535766]"
                  >
                    Recipient Name
                  </Label>
                  <Input
                    id={nameId}
                    type="text"
                    autoComplete="name"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    required
                    minLength={2}
                    className="mt-1 h-8 text-xs font-medium"
                  />
                </div>

                <div>
                  <Label
                    htmlFor={emailId}
                    className="text-[11px] font-bold uppercase text-[#535766]"
                  >
                    Email Address
                  </Label>
                  <Input
                    id={emailId}
                    type="email"
                    autoComplete="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    required
                    className="mt-1 h-8 text-xs font-medium"
                  />
                </div>

                <div>
                  <Label
                    htmlFor={addrId}
                    className="text-[11px] font-bold uppercase text-[#535766]"
                  >
                    Delivery Address
                  </Label>
                  <Textarea
                    id={addrId}
                    rows={2}
                    autoComplete="street-address"
                    value={addressSummary}
                    onChange={(e) => setAddressSummary(e.target.value)}
                    required
                    minLength={5}
                    className="mt-1 min-h-14 text-xs font-medium"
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
                    <AnimatedValue valueKey={total}>
                      ₹{total.toLocaleString("en-IN")}
                    </AnimatedValue>
                  </div>
                </div>

                <Button
                  type="submit"
                  disabled={placing}
                  size="lg"
                  className="w-full bg-[#FF3F6C] text-xs font-extrabold uppercase tracking-wider text-white hover:bg-[#E62E5A]"
                >
                  {placing
                    ? "Placing Order..."
                    : `Place Simulation Order · ₹${total.toLocaleString("en-IN")}`}
                </Button>
              </form>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
