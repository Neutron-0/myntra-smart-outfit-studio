"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, MessageSquarePlus, PackageCheck } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import type {
  FeedbackOutcome,
  FitRating,
  OrderItemRecord,
  OrderRecord,
} from "@/lib/types";

export default function OrdersPage() {
  const { showToast } = useStore();
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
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
    try {
      const res = await fetch("/api/orders");
      const data = await res.json();
      setOrders(data.orders ?? []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetch("/api/orders")
      .then((res) => res.json())
      .then((data) => {
        if (active) {
          setOrders(data.orders ?? []);
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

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
      if (res.ok) {
        showToast("Fit feedback recorded & synced to Store Insights!");
        setActiveItem(null);
        await loadOrders();
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#282C3F]">
            Orders &amp; Fit-Feedback Loop
          </h1>
          <p className="text-sm text-[#535766]">
            Submit post-order fit ratings and return reasons to improve Store
            Insights and future size recommendations.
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
              className="h-40 animate-pulse rounded-xl bg-[#F5F5F6]"
            />
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div
              key={order.id}
              className="rounded-2xl border border-[#EAEAEC] bg-white p-5 shadow-xs space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EAEAEC] pb-3">
                <div className="flex items-center gap-2.5">
                  <PackageCheck className="h-5 w-5 text-[#03A685]" />
                  <div>
                    <p className="text-sm font-extrabold text-[#282C3F]">
                      Order {order.orderNumber}
                    </p>
                    <p className="text-xs text-[#7E818C]">
                      {order.customerName} · {order.addressSummary}
                    </p>
                  </div>
                </div>
                <div className="text-right">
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
                      <img
                        src={item.productImageUrl}
                        alt={item.productName}
                        className="h-16 w-14 rounded-lg object-cover bg-[#F5F5F6]"
                      />
                      <div>
                        <p className="text-[11px] font-extrabold uppercase text-[#7E818C]">
                          {item.productBrand}
                        </p>
                        <p className="text-sm font-bold text-[#282C3F]">
                          {item.productName}
                        </p>
                        <div className="mt-1 flex flex-wrap gap-2 text-xs text-[#535766]">
                          <span>Size: <strong>{item.selectedSize}</strong></span>
                          <span>Qty: {item.quantity}</span>
                          {item.fitConfidence && (
                            <span className="text-[#03A685] font-semibold">
                              Advised: {item.recommendedSize} ({item.fitConfidence}%)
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

      {/* Fit Feedback Modal */}
      {activeItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleSubmitFeedback}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4"
          >
            <h2 className="text-lg font-extrabold text-[#282C3F]">
              How did {activeItem.item.productName} fit?
            </h2>
            <p className="text-xs text-[#7E818C]">
              Ordered Size: <strong>{activeItem.item.selectedSize}</strong>
            </p>

            <div>
              <label className="block text-xs font-extrabold uppercase text-[#535766]">
                Fit Rating
              </label>
              <select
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

            <div>
              <label className="block text-xs font-extrabold uppercase text-[#535766]">
                Action
              </label>
              <div className="mt-1.5 grid grid-cols-3 gap-2">
                {(["Keep", "Exchange", "Return"] as FeedbackOutcome[]).map(
                  (opt) => (
                    <button
                      key={opt}
                      type="button"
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
            </div>

            {outcome !== "Keep" && (
              <div>
                <label className="block text-xs font-extrabold uppercase text-[#535766]">
                  Return / Exchange Reason
                </label>
                <select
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
              <label className="block text-xs font-extrabold uppercase text-[#535766]">
                Quick Note (Optional)
              </label>
              <textarea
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
        </div>
      )}
    </div>
  );
}
