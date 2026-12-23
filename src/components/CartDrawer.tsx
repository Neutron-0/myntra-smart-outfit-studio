"use client";

import React, { useEffect, useId, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertCircle,
  ExternalLink,
  MapPin,
  Minus,
  Plus,
  ShoppingBag,
  Tag,
  Trash2,
  Truck,
} from "lucide-react";
import { AnimatedValue } from "@/components/motion/MotionPrimitives";
import { ConfirmedSealVector } from "@/components/motion/FashionVectors";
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
import { DEV_PREVIEW_CATALOGUE } from "@/lib/dev-preview-catalogue";
import { listItemVariants } from "@/lib/motion/presets";
import { getMyntraRedirectTarget } from "@/lib/myntra-redirect";
import { calculateShippingQuote, type ShippingQuote } from "@/lib/shipping";
import { calculateSizeRecommendation } from "@/lib/size-advisor";
import type { DeliveryMethod, OrderRecord } from "@/lib/types";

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
    getVariantAvailableQty,
    placeDemoOrder,
    showToast,
  } = useStore();

  const couponId = useId();
  const pincodeId = useId();
  const nameId = useId();
  const emailId = useId();
  const addrId = useId();

  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState(user?.email ?? "");
  const effectiveCustomerEmail = customerEmail || user?.email || "";
  const [addressSummary, setAddressSummary] = useState("");
  const [pincode, setPincode] = useState("560034");
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>("standard");
  const [shippingResult, setShippingResult] = useState<{
    key: string;
    quote: ShippingQuote;
  } | null>(null);
  const [shippingNow, setShippingNow] = useState<Date>(() => new Date(0));
  const [checkingPincode, setCheckingPincode] = useState(false);

  useEffect(() => {
    queueMicrotask(() => setShippingNow(new Date()));
  }, []);

  const [couponCode, setCouponCode] = useState("");
  const [placing, setPlacing] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [placedOrder, setPlacedOrder] = useState<OrderRecord | null>(null);

  const subtotalPaise = cart.reduce(
    (sum, item) => sum + item.product.pricePaise * item.quantity,
    0
  );
  const subtotal = Math.round(subtotalPaise / 100);
  const normalizedCoupon = couponCode.trim().toUpperCase();
  const isInvalidCoupon =
    normalizedCoupon.length > 0 &&
    normalizedCoupon !== "OUTFIT15" &&
    normalizedCoupon !== "MYNTRA10";
  const discountPaise =
    normalizedCoupon === "OUTFIT15"
      ? Math.round(subtotalPaise * 0.15)
      : normalizedCoupon === "MYNTRA10"
      ? Math.round(subtotalPaise * 0.1)
      : 0;
  const discount = Math.round(discountPaise / 100);

  const cleanPincode = pincode.trim();
  const shippingKey = `${cleanPincode}:${subtotalPaise}:${deliveryMethod}`;

  // Live shipping quote via /api/shipping (falls back cleanly to pure calculation)
  useEffect(() => {
    if (cart.length === 0 || !cleanPincode) {
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setCheckingPincode(true);
      try {
        const params = new URLSearchParams({
          pincode: cleanPincode,
          subtotalPaise: String(subtotalPaise),
          deliveryMethod,
        });
        const res = await fetch(`/api/shipping?${params.toString()}`, {
          signal: controller.signal,
        });
        if (res.ok) {
          const data = (await res.json()) as ShippingQuote;
          setShippingResult({ key: shippingKey, quote: data });
        } else {
          setShippingResult({
            key: shippingKey,
            quote: calculateShippingQuote({
              pincode: cleanPincode,
              subtotalPaise,
              deliveryMethod,
            }),
          });
        }
      } catch {
        // ignore abort
      } finally {
        setCheckingPincode(false);
      }
    }, 200);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [cleanPincode, subtotalPaise, deliveryMethod, cart.length, shippingKey]);

  const effectiveShippingQuote =
    shippingResult && shippingResult.key === shippingKey
      ? shippingResult.quote
      : calculateShippingQuote({
          pincode: cleanPincode,
          subtotalPaise,
          deliveryMethod,
          now: shippingNow,
        });
  const shipping = effectiveShippingQuote.serviceable
    ? effectiveShippingQuote.shipping
    : 0;
  const total = Math.max(0, subtotal - discount) + shipping;

  const isLocalDemoMode =
    !authConfigured || !user || cart.some((c) => c.product.isDemo);

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;
    if (!effectiveShippingQuote.serviceable) {
      setCheckoutError(effectiveShippingQuote.note);
      return;
    }
    setCheckoutError(null);
    setPlacing(true);
    try {
      if (isLocalDemoMode) {
        const result = placeDemoOrder({
          customerName,
          customerEmail: effectiveCustomerEmail || "demo@myntra-studio.local",
          addressSummary,
          pincode: pincode.trim(),
          deliveryMethod,
          couponCode: normalizedCoupon || null,
        });
        if (!result.ok) {
          setCheckoutError(result.error);
          return;
        }
        setPlacedOrder(result.order);
        setCouponCode("");
        setCheckoutError(null);
        showToast(`Stock reserved · Order ${result.order.orderNumber}`);
        return;
      }

      const checkoutItems = cart.map((c) => {
        const liveAdvice =
          fitProfile && c.product.category !== "Accessories"
            ? calculateSizeRecommendation(
                fitProfile,
                c.product.garmentFit,
                getLocalFeedbackSkew(c.product.id),
                c.product.variants
              )
            : null;
        const variantId =
          c.variantId ??
          c.product.variants?.find((v) => v.sizeCode === c.selectedSize)?.id;
        return {
          productId: c.product.id,
          variantId,
          productName: c.product.name,
          quantity: c.quantity,
          recommendedSize:
            liveAdvice?.recommendedSize ?? c.recommendedSize ?? null,
          fitConfidence:
            liveAdvice?.confidencePct ?? c.fitConfidence ?? null,
        };
      });

      const missingVariant = checkoutItems.find((i) => !i.variantId);
      if (missingVariant) {
        setCheckoutError(
          `Missing size variant identifier for ${missingVariant.productName}. Please remove and re-add it to your bag.`
        );
        return;
      }

      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          customerEmail: effectiveCustomerEmail,
          addressSummary,
          pincode: pincode.trim(),
          deliveryMethod,
          couponCode: normalizedCoupon || null,
          items: checkoutItems.map((i) => ({
            productId: i.productId,
            variantId: i.variantId,
            quantity: i.quantity,
            recommendedSize: i.recommendedSize,
            fitConfidence: i.fitConfidence,
          })),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        const message =
          typeof json?.error === "string"
            ? json.error
            : json?.error?.message ?? "Unable to complete checkout.";
        setCheckoutError(message);
        return;
      }
      const order = json?.success ? json.data?.order : json?.order;
      setPlacedOrder(order ?? null);
      setCouponCode("");
      setCheckoutError(null);
      clearCart();
      showToast("Order reserved & stock updated!");
    } catch {
      setCheckoutError("Network error during checkout.");
    } finally {
      setPlacing(false);
    }
  };

  const openMyntraForProduct = (product: Parameters<typeof getMyntraRedirectTarget>[0]) => {
    const target = getMyntraRedirectTarget(product);
    window.open(target.url, "_blank", "noopener,noreferrer");
  };

  return (
    <Sheet
      open={isCartOpen}
      onOpenChange={(open) => {
        if (!open) setPlacedOrder(null);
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
          {placedOrder ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-4 rounded-2xl border border-[#03A685]/30 bg-[#E6F7F3] p-5 text-center"
            >
              <ConfirmedSealVector className="mx-auto h-12 w-12" />
              <div>
                <h2 className="text-lg font-extrabold text-[#282C3F]">
                  Stock Reserved — Complete Payment on Myntra
                </h2>
                <p className="mt-1 text-xs font-semibold text-[#535766]">
                  Order ID:{" "}
                  <span className="font-mono">{placedOrder.orderNumber}</span>
                </p>
                <p className="mt-2 text-xs text-[#535766]">
                  Live inventory was decremented for your selected sizes. Because
                  Myntra does not expose a public cart/payment API, open each item
                  below to finish payment directly in the Myntra app or site.
                </p>
              </div>

              <div className="space-y-2 text-left">
                {placedOrder.items.map((item) => {
                  const catalogMatch = DEV_PREVIEW_CATALOGUE.find(
                    (p) => p.id === item.productId
                  );
                  const target = getMyntraRedirectTarget({
                    name: item.productName,
                    brand: item.productBrand,
                    color: catalogMatch?.color ?? "",
                    productType: catalogMatch?.productType ?? item.productName,
                    department: catalogMatch?.department,
                    sourceUrl: catalogMatch?.sourceUrl ?? null,
                    isDemo: catalogMatch ? catalogMatch.isDemo : placedOrder.isSimulation,
                  });
                  return (
                    <a
                      key={item.id}
                      href={target.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between gap-2 rounded-xl border border-[#03A685]/30 bg-white px-3 py-2.5 text-xs font-bold text-[#282C3F] transition hover:border-[#FF3F6C] hover:text-[#FF3F6C]"
                    >
                      <span className="truncate">
                        {item.productName} ({item.selectedSize}) ×{item.quantity}
                      </span>
                      <span className="inline-flex shrink-0 items-center gap-1 text-[#FF3F6C]">
                        Pay on Myntra <ExternalLink className="h-3.5 w-3.5" />
                      </span>
                    </a>
                  );
                })}
              </div>

              <div className="flex flex-col gap-2 pt-1">
                <a
                  href="https://www.myntra.com/checkout/cart"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#FF3F6C] px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-white hover:bg-[#E62E5A]"
                >
                  Open Myntra App / Site
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setPlacedOrder(null);
                    setCartOpen(false);
                    router.push("/orders");
                  }}
                  className="w-full border-[#282C3F]/20 bg-white text-xs font-extrabold uppercase tracking-wider text-[#282C3F]"
                >
                  Track Order &amp; Fit Feedback
                </Button>
              </div>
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
                  const availableQty = getVariantAvailableQty(
                    item.product,
                    item.selectedSize
                  );
                  const atMaxStock =
                    typeof availableQty === "number" &&
                    item.quantity >= availableQty;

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

                        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs">
                          <Badge variant="secondary" className="text-[11px]">
                            Size: {item.selectedSize}
                          </Badge>
                          {displayConfidence && (
                            <Badge className="bg-[#E6F7F3] text-[11px] font-bold text-[#03A685]">
                              {displayConfidence}% Fit
                            </Badge>
                          )}
                          {typeof availableQty === "number" && (
                            <span
                              className={`text-[10px] font-bold tabular-nums ${
                                availableQty === 0
                                  ? "text-[#B91C1C]"
                                  : availableQty <= 3
                                  ? "text-[#C2410C]"
                                  : "text-[#03A685]"
                              }`}
                            >
                              {availableQty === 0
                                ? "Out of stock"
                                : `${availableQty} left`}
                            </span>
                          )}
                        </div>

                        <div className="mt-2 flex items-center justify-between gap-2">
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
                              disabled={atMaxStock}
                              onClick={() =>
                                updateCartQty(
                                  item.product.id,
                                  item.selectedSize,
                                  1
                                )
                              }
                              aria-label={`Increase quantity of ${item.product.name}`}
                              className="rounded border border-[#D4D5D9] p-1 hover:bg-[#F5F5F6] disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => openMyntraForProduct(item.product)}
                              className="inline-flex items-center gap-0.5 text-[10px] font-extrabold text-[#FF3F6C] hover:underline"
                            >
                              Myntra <ExternalLink className="h-2.5 w-2.5" />
                            </button>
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
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>

              {/* Delivery Pincode & Charges */}
              <div className="space-y-2.5 rounded-xl border border-[#EAEAEC] bg-[#FAFAFB] p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <Label
                    htmlFor={pincodeId}
                    className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wide text-[#282C3F]"
                  >
                    <MapPin className="h-3.5 w-3.5 text-[#FF3F6C]" />
                    Delivery &amp; Charges
                  </Label>
                  {effectiveShippingQuote.serviceable && (
                    <Badge variant="secondary" className="text-[10px]">
                      {effectiveShippingQuote.zoneLabel}
                    </Badge>
                  )}
                </div>

                <div className="flex gap-2">
                  <Input
                    id={pincodeId}
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={pincode}
                    onChange={(e) =>
                      setPincode(e.target.value.replace(/\D/g, "").slice(0, 6))
                    }
                    placeholder="6-digit pincode"
                    className="h-8 bg-white text-xs font-bold tabular-nums"
                  />
                  <div className="grid shrink-0 grid-cols-2 rounded-md border border-[#D4D5D9] bg-white p-0.5 text-[10px] font-extrabold">
                    <button
                      type="button"
                      onClick={() => setDeliveryMethod("standard")}
                      className={`rounded px-2 py-1 transition ${
                        deliveryMethod === "standard"
                          ? "bg-[#282C3F] text-white"
                          : "text-[#535766]"
                      }`}
                    >
                      Std
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeliveryMethod("express")}
                      className={`rounded px-2 py-1 transition ${
                        deliveryMethod === "express"
                          ? "bg-[#FF3F6C] text-white"
                          : "text-[#535766]"
                      }`}
                    >
                      Express
                    </button>
                  </div>
                </div>

                <div className="flex items-start gap-2 text-[11px] text-[#535766]">
                  <Truck
                    className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                      effectiveShippingQuote.serviceable
                        ? "text-[#03A685]"
                        : "text-[#B91C1C]"
                    }`}
                  />
                  <div>
                    {checkingPincode ? (
                      <span>Checking serviceability...</span>
                    ) : effectiveShippingQuote.serviceable ? (
                      <>
                        <p className="font-bold text-[#282C3F]">
                          Est. {effectiveShippingQuote.estimatedDeliveryLabel} ·{" "}
                          {shipping === 0 ? (
                            <span className="text-[#03A685]">FREE</span>
                          ) : (
                            <span>₹{shipping}</span>
                          )}
                          {effectiveShippingQuote.codAvailable
                            ? " · COD eligible"
                            : " · Prepaid only"}
                        </p>
                        <p className="text-[10px] text-[#686B78]">
                          {effectiveShippingQuote.note}
                        </p>
                      </>
                    ) : (
                      <p className="font-semibold text-[#B91C1C]">
                        {effectiveShippingQuote.note}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <form
                onSubmit={handleCheckout}
                className="space-y-3 border-t border-[#EAEAEC] pt-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#535766]">
                    Reserve Stock &amp; Pay on Myntra
                  </h2>
                  <Badge variant="secondary" className="text-[10px]">
                    {isLocalDemoMode ? "Local Inventory" : "Supabase Live"}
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
                  {isInvalidCoupon && (
                    <p className="mt-1 text-[10px] font-semibold text-[#B91C1C]">
                      Unrecognized code. Try OUTFIT15 (15% off) or MYNTRA10 (10% off).
                    </p>
                  )}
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
                    value={effectiveCustomerEmail}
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
                  <div className="flex justify-between text-[#535766]">
                    <span>
                      Delivery ({deliveryMethod === "express" ? "Express" : "Standard"})
                    </span>
                    <span className={shipping === 0 ? "font-bold text-[#03A685]" : ""}>
                      {shipping === 0 ? "FREE" : `₹${shipping.toLocaleString("en-IN")}`}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-[#EAEAEC] pt-1.5 text-sm font-extrabold text-[#282C3F]">
                    <span>Estimated Total</span>
                    <AnimatedValue valueKey={total}>
                      ₹{total.toLocaleString("en-IN")}
                    </AnimatedValue>
                  </div>
                </div>

                <p className="text-[10px] leading-relaxed text-[#686B78]">
                  No payment is taken here. Reserving updates live stock in your
                  store and gives you direct Myntra links to complete payment in
                  the Myntra app/site.
                </p>

                <div className="sticky bottom-0 -mx-1 border-t border-[#EAEAEC] bg-white pt-3 pb-4">
                  <Button
                    type="submit"
                    disabled={placing || !effectiveShippingQuote.serviceable}
                    size="lg"
                    className="w-full bg-[#FF3F6C] text-xs font-extrabold uppercase tracking-wider text-white hover:bg-[#E62E5A]"
                  >
                    {placing
                      ? "Reserving Stock..."
                      : `Reserve & Continue to Myntra · ₹${total.toLocaleString("en-IN")}`}
                  </Button>
                </div>
              </form>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
