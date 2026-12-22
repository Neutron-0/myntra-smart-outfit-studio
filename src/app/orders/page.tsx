"use client";

import React, { useEffect, useId, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  MessageSquarePlus,
  PackageCheck,
} from "lucide-react";
import { NativeDialog } from "@/components/NativeDialog";
import { useStore } from "@/context/StoreContext";
import type {
  FeedbackOutcome,
  FitRating,
  OrderItemRecord,
  OrderRecord,
} from "@/lib/types";

export default function OrdersPage() {
  const { user, setAuthModalOpen, showToast } = useStore();
  const feedbackTitleId = useId();
  const ratingSelectId = useId();
  const reasonSelectId = useId();
  const commentId = useId();

  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [needsAuth, setNeedsAuth] = useState(false);

  const [activeItem, setActiveItem] = useState<{
    orderId: string;
    item: OrderItemRecord;
  } | null>(null);

  const [fitRating, setFitRating] = useState<FitRating>("Perfect Fit");
  const [outcome, setOutcome] = useState<FeedbackOutcome>("Keep");
  const [returnReason, setReturnReason] = useState("None - Keeping It");
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadOrders = async () => {
    setLoading(true);
    setErrorMsg(null);
    setNeedsAuth(false);
    try {
      const res = await fetch("/api/orders");
      const data = await res.json();
      if (res.status === 401) {
        setNeedsAuth(true);
        setOrders([]);
        return;
      }
      if (!res.ok) {
        setErrorMsg(data.error || "Unable to load orders.");
        setOrders([]);
        return;
      }
      setOrders(data.orders ?? []);
    } catch {
      setErrorMsg("Network error loading orders.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetch("/api/orders")
      .then(async (res) => {
        const data = await res.json();
        if (!active) return;
        if (res.status === 401) {
          setNeedsAuth(true);
          setOrders([]);
        } else if (!res.ok) {
          setErrorMsg(data.error || "Unable to load orders.");
        } else {
          setOrders(data.orders ?? []);
        }
        setLoading(false);
      })
      .catch(() => {
        if (active) {
          setErrorMsg("Network error loading orders.");
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [user]);

  const openFeedback = (orderId: string, item: OrderItemRecord) => {
    setActiveItem({ orderId, item });
    setFitRating("Perfect Fit");
    setOutcome("Keep");
    setReturnReason("None - Keeping It");
    setComment("");
  };

  const handleSubmitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeItem) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: activeItem.orderId,
          orderItemId: activeItem.item.id,
          productId: activeItem.item.productId,
          variantId: activeItem.item.variantId,
          selectedSize: activeItem.item.selectedSize,
          fitRating,
          outcome,
          returnReason:
            outcome === "Keep" ? "None - Keeping It" : returnReason,
          comment,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Failed to record feedback");
        return;
      }
      showToast("Fit feedback recorded & synced to Store Insights!");
      setActiveItem(null);
      await loadOrders();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#282C3F]">
            Orders &amp; Fit-Feedback Loop
          </h1>
          <p className="mt-1 text-sm text-[#535766]">
            Submit post-order fit ratings and return reasons to calibrate future
            size recommendations.
          </p>
        </div>
        <Link
          href="/insights"
          className="rounded-lg bg-[#282C3F] px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-white hover:bg-[#3E4152]"
        >
          View Store Insights →
        </Link>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="h-36 animate-pulse rounded-xl bg-[#F5F5F6]"
            />
          ))}
        </div>
      ) : needsAuth ? (
        <div className="rounded-2xl border border-[#EAEAEC] bg-[#FAFAFB] p-8 text-center space-y-3">
          <PackageCheck className="mx-auto h-10 w-10 text-[#686B78]" />
          <h2 className="text-base font-extrabold text-[#282C3F]">
            Sign In to View Your Orders
          </h2>
          <p className="text-xs text-[#535766]">
            Orders and fit feedback are private to your authenticated account.
          </p>
          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            className="rounded-lg bg-[#FF3F6C] px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider text-white hover:bg-[#E62E5A]"
          >
            Sign In / Create Account
          </button>
        </div>
      ) : errorMsg ? (
        <div className="rounded-2xl border border-[#EAEAEC] bg-[#FAFAFB] p-8 text-center space-y-2">
          <AlertCircle className="mx-auto h-9 w-9 text-[#686B78]" />
          <p className="text-sm font-bold text-[#282C3F]">{errorMsg}</p>
        </div>
      ) : orders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#D4D5D9] p-12 text-center space-y-3">
          <PackageCheck className="mx-auto h-10 w-10 text-[#686B78]" />
          <h2 className="text-base font-extrabold text-[#282C3F]">
            No orders placed yet
          </h2>
          <p className="text-xs text-[#686B78]">
            Place a mock order from your shopping bag to test the fit-feedback
            loop.
          </p>
          <Link
            href="/"
            className="inline-block rounded-lg bg-[#FF3F6C] px-4 py-2 text-xs font-bold text-white"
          >
            Browse Catalogue
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div
              key={order.id}
              className="space-y-4 rounded-2xl border border-[#EAEAEC] bg-white p-5 shadow-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EAEAEC] pb-3">
                <div className="flex items-center gap-2.5">
                  <PackageCheck className="h-5 w-5 text-[#03A685]" />
                  <div>
                    <p className="text-sm font-extrabold text-[#282C3F]">
                      Order {order.orderNumber}
                    </p>
                    <p className="text-xs text-[#686B78]">
                      {order.customerName} · {order.addressSummary}
                    </p>
                  </div>
                </div>
                <div className="text-right tabular-nums">
                  <span className="rounded-full bg-[#E6F7F3] px-2.5 py-1 text-[11px] font-extrabold text-[#03A685]">
                    {order.status}
                  </span>
                  <p className="mt-1 text-sm font-extrabold text-[#282C3F]">
                    ₹{order.total.toLocaleString("en-IN")}
                  </p>
                </div>
              </div>

              <div className="divide-y divide-[#F5F5F6]">
                {order.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-4 py-3"
                  >
                    <div className="flex items-center gap-3">
                      {item.productImageUrl && (
                        <img
                          src={item.productImageUrl}
                          alt={item.productName}
                          className="h-16 w-14 rounded-lg bg-[#F5F5F6] object-cover"
                        />
                      )}
                      <div>
                        <p className="text-[11px] font-extrabold uppercase text-[#686B78]">
                          {item.productBrand}
                        </p>
                        <p className="text-sm font-bold text-[#282C3F]">
                          {item.productName}
                        </p>
                        <div className="mt-1 flex flex-wrap gap-2 text-xs text-[#535766] tabular-nums">
                          <span>
                            Size: <strong>{item.selectedSize}</strong>
                          </span>
                          <span>Qty: {item.quantity}</span>
                          <span>₹{item.unitPrice.toLocaleString("en-IN")}</span>
                          {item.fitConfidence && (
                            <span className="font-semibold text-[#03A685]">
                              Advised: {item.recommendedSize} ({item.fitConfidence}
                              %)
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {item.feedbackSubmitted ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E6F7F3] px-3 py-1.5 text-xs font-bold text-[#03A685]">
                        <CheckCircle2 className="h-4 w-4" />
                        Fit Feedback Submitted
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => openFeedback(order.id, item)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#FF3F6C] bg-[#FFF0F4] px-3.5 py-2 text-xs font-extrabold text-[#FF3F6C] hover:bg-[#FFE0E8]"
                      >
                        <MessageSquarePlus className="h-4 w-4" />
                        Rate Fit / Return
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Native <dialog> Fit Feedback Modal */}
      <NativeDialog
        open={Boolean(activeItem)}
        onClose={() => setActiveItem(null)}
        ariaLabelledBy={feedbackTitleId}
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
      >
        {activeItem && (
          <form onSubmit={handleSubmitFeedback} className="space-y-4">
            <h1
              id={feedbackTitleId}
              className="text-lg font-extrabold text-[#282C3F]"
            >
              How did {activeItem.item.productName} fit?
            </h1>
            <p className="text-xs text-[#686B78]">
              Ordered Size: <strong>{activeItem.item.selectedSize}</strong>
            </p>

            <div>
              <label
                htmlFor={ratingSelectId}
                className="block text-xs font-extrabold uppercase text-[#535766]"
              >
                Fit Rating
              </label>
              <select
                id={ratingSelectId}
                value={fitRating}
                onChange={(e) => setFitRating(e.target.value as FitRating)}
                className="mt-1.5 w-full rounded-lg border border-[#D4D5D9] px-3 py-2 text-sm font-semibold"
              >
                <option value="Perfect Fit">Perfect Fit</option>
                <option value="Runs Small">Runs Small</option>
                <option value="Runs Large">Runs Large</option>
                <option value="Too Short">Too Short</option>
                <option value="Too Long">Too Long</option>
              </select>
            </div>

            <fieldset>
              <legend className="block text-xs font-extrabold uppercase text-[#535766]">
                Action
              </legend>
              <div className="mt-1.5 grid grid-cols-3 gap-2">
                {(["Keep", "Exchange", "Return"] as FeedbackOutcome[]).map(
                  (opt) => (
                    <button
                      key={opt}
                      type="button"
                      aria-pressed={outcome === opt}
                      onClick={() => {
                        setOutcome(opt);
                        if (opt === "Keep") {
                          setReturnReason("None - Keeping It");
                        } else if (returnReason === "None - Keeping It") {
                          setReturnReason("Size Too Tight");
                        }
                      }}
                      className={`rounded-lg border py-2 text-xs font-bold ${
                        outcome === opt
                          ? "border-[#FF3F6C] bg-[#FFF0F4] text-[#FF3F6C]"
                          : "border-[#D4D5D9] text-[#282C3F]"
                      }`}
                    >
                      {opt}
                    </button>
                  )
                )}
              </div>
            </fieldset>

            {outcome !== "Keep" && (
              <div>
                <label
                  htmlFor={reasonSelectId}
                  className="block text-xs font-extrabold uppercase text-[#535766]"
                >
                  Return / Exchange Reason
                </label>
                <select
                  id={reasonSelectId}
                  value={returnReason}
                  onChange={(e) => setReturnReason(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[#D4D5D9] px-3 py-2 text-sm font-semibold"
                >
                  <option value="Size Too Tight">Size Too Tight</option>
                  <option value="Size Too Loose">Size Too Loose</option>
                  <option value="Length Issue">Length Issue</option>
                  <option value="Fabric/Color Mismatch">
                    Fabric/Color Mismatch
                  </option>
                </select>
              </div>
            )}

            <div>
              <label
                htmlFor={commentId}
                className="block text-xs font-extrabold uppercase text-[#535766]"
              >
                Quick Note (Optional)
              </label>
              <textarea
                id={commentId}
                rows={2}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="e.g. Shoulders felt slightly snug..."
                className="mt-1.5 w-full rounded-lg border border-[#D4D5D9] px-3 py-2 text-sm"
              />
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setActiveItem(null)}
                className="flex-1 rounded-lg border border-[#D4D5D9] py-2.5 text-xs font-bold text-[#535766]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 rounded-lg bg-[#FF3F6C] py-2.5 text-xs font-extrabold uppercase text-white hover:bg-[#E62E5A]"
              >
                {submitting ? "Saving..." : "Submit Feedback"}
              </button>
            </div>
          </form>
        )}
      </NativeDialog>
    </div>
  );
}
