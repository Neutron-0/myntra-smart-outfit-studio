"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Minus,
  Plus,
  ShoppingBag,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";

export function CartDrawer() {
  const router = useRouter();
  const {
    cart,
    isCartOpen,
    setCartOpen,
    updateCartQty,
    removeFromCart,
    clearCart,
    showToast,
  } = useStore();

  const [customerName, setCustomerName] = useState("Aarav Sharma");
  const [customerEmail, setCustomerEmail] = useState("aarav@myntra-insider.in");
  const [addressSummary, setAddressSummary] = useState(
    "Koramangala 4th Block, Bengaluru 560034"
  );
  const [couponCode, setCouponCode] = useState("OUTFIT15");
  const [placing, setPlacing] = useState(false);
  const [placedOrderNumber, setPlacedOrderNumber] = useState<string | null>(
    null
  );

  if (!isCartOpen) return null;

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

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;
    setPlacing(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          customerEmail,
          addressSummary,
          couponCode: normalizedCoupon || null,
          items: cart.map((c) => ({
            productId: c.product.id,
            variantId:
              c.variantId ??
              c.product.variants?.find((v) => v.sizeCode === c.selectedSize)?.id ??
              "",
            quantity: c.quantity,
            recommendedSize: c.recommendedSize ?? null,
            fitConfidence: c.fitConfidence ?? null,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Failed to place order");
        return;
      }
      setPlacedOrderNumber(data.order.orderNumber);
      clearCart();
      showToast(`Order ${data.order.orderNumber} placed!`);
    } finally {
      setPlacing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-xs">
      <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#EAEAEC] px-5 py-4">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-[#FF3F6C]" />
            <h2 className="text-base font-extrabold text-[#282C3F]">
              Shopping Bag ({cart.reduce((s, i) => s + i.quantity, 0)})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              setPlacedOrderNumber(null);
              setCartOpen(false);
            }}
            aria-label="Close bag"
            className="rounded-lg p-1.5 text-[#535766] hover:bg-[#F5F5F6]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {placedOrderNumber ? (
            <div className="rounded-2xl border border-[#03A685]/30 bg-[#E6F7F3] p-6 text-center">
              <CheckCircle2 className="mx-auto h-12 w-12 text-[#03A685]" />
              <h3 className="mt-3 text-lg font-extrabold text-[#282C3F]">
                Order Confirmed!
              </h3>
              <p className="mt-1 text-xs font-semibold text-[#535766]">
                Order ID: <span className="font-mono">{placedOrderNumber}</span>
              </p>
              <p className="mt-3 text-xs text-[#535766]">
                Help future shoppers by rating the fit once you try it on.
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
                Your bag is empty
              </p>
              <p className="mt-1 text-xs text-[#7E818C]">
                Add items from the Catalog or complete a Look in the Outfit Builder.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {cart.map((item) => (
                <div
                  key={`${item.product.id}-${item.selectedSize}`}
                  className="flex gap-3 rounded-xl border border-[#EAEAEC] p-3"
                >
                  <img
                    src={item.product.imageUrl}
                    alt={item.product.name}
                    className="h-20 w-18 rounded-lg object-cover bg-[#F5F5F6]"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[11px] font-extrabold uppercase text-[#7E818C]">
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
                        aria-label="Remove item"
                        className="text-[#94969F] hover:text-[#FF3F6C]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                      <span className="rounded bg-[#F5F5F6] px-2 py-0.5 font-bold text-[#282C3F]">
                        Size: {item.selectedSize}
                      </span>
                      {item.fitConfidence && (
                        <span className="rounded bg-[#E6F7F3] px-2 py-0.5 text-[11px] font-bold text-[#03A685]">
                          {item.fitConfidence}% Fit Match
                        </span>
                      )}
                    </div>

                    <div className="mt-2 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            updateCartQty(item.product.id, item.selectedSize, -1)
                          }
                          className="rounded border border-[#D4D5D9] p-1 hover:bg-[#F5F5F6]"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="text-xs font-bold">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() =>
                            updateCartQty(item.product.id, item.selectedSize, 1)
                          }
                          className="rounded border border-[#D4D5D9] p-1 hover:bg-[#F5F5F6]"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                      <span className="text-sm font-extrabold text-[#282C3F]">
                        ₹{(item.product.price * item.quantity).toLocaleString("en-IN")}
                      </span>
                    </div>
                  </div>
                </div>
              ))}

              <form onSubmit={handleCheckout} className="space-y-3 border-t border-[#EAEAEC] pt-4">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#535766]">
                  Express Checkout
                </h3>

                <div className="flex items-center gap-2 rounded-lg border border-dashed border-[#FF3F6C]/50 bg-[#FFF5F7] px-3 py-2">
                  <Tag className="h-4 w-4 text-[#FF3F6C]" />
                  <input
                    type="text"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value)}
                    placeholder="Coupon (OUTFIT15 or MYNTRA10)"
                    className="w-full bg-transparent text-xs font-bold uppercase text-[#282C3F] focus:outline-none"
                  />
                  {discount > 0 && (
                    <span className="shrink-0 whitespace-nowrap text-[11px] font-extrabold text-[#03A685]">
                      -₹{discount.toLocaleString("en-IN")}
                    </span>
                  )}
                </div>

                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Full Name"
                  required
                  className="w-full rounded-lg border border-[#D4D5D9] px-3 py-2 text-xs font-medium focus:border-[#FF3F6C] focus:outline-none"
                />
                <input
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="Email Address"
                  required
                  className="w-full rounded-lg border border-[#D4D5D9] px-3 py-2 text-xs font-medium focus:border-[#FF3F6C] focus:outline-none"
                />
                <input
                  type="text"
                  value={addressSummary}
                  onChange={(e) => setAddressSummary(e.target.value)}
                  placeholder="Delivery Address"
                  required
                  className="w-full rounded-lg border border-[#D4D5D9] px-3 py-2 text-xs font-medium focus:border-[#FF3F6C] focus:outline-none"
                />

                <div className="space-y-1 rounded-xl bg-[#F5F5F6] p-3 text-xs">
                  <div className="flex justify-between text-[#535766]">
                    <span>Bag Total</span>
                    <span>₹{subtotal.toLocaleString("en-IN")}</span>
                  </div>
                  <div className="flex justify-between text-[#03A685] font-semibold">
                    <span>Coupon Discount</span>
                    <span>-₹{discount.toLocaleString("en-IN")}</span>
                  </div>
                  <div className="flex justify-between border-t border-[#EAEAEC] pt-1.5 text-sm font-extrabold text-[#282C3F]">
                    <span>Total Payable</span>
                    <span>₹{total.toLocaleString("en-IN")}</span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={placing}
                  className="w-full rounded-lg bg-[#FF3F6C] py-3 text-xs font-extrabold uppercase tracking-wider text-white transition hover:bg-[#E62E5A] disabled:opacity-60"
                >
                  {placing ? "Placing Order..." : `Place Order · ₹${total.toLocaleString("en-IN")}`}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
