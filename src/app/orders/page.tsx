"use client";

import React, { useEffect, useId, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  ExternalLink,
  MessageSquarePlus,
  PackageCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useStore } from "@/context/StoreContext";
import { DEV_PREVIEW_CATALOGUE } from "@/lib/dev-preview-catalogue";
import { getMyntraRedirectTarget } from "@/lib/myntra-redirect";
import type {
  FeedbackOutcome,
  FitRating,
  OrderItemRecord,
  OrderRecord,
} from "@/lib/types";

export default function OrdersPage() {
  const {
    user,
    authConfigured,
    demoOrders,
    submitDemoFeedback,
    showToast,
  } = useStore();

  const ratingSelectId = useId();
  const reasonSelectId = useId();
  const commentId = useId();

  const [remoteOrders, setRemoteOrders] = useState<OrderRecord[]>([]);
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

  const isLocalDemoMode = !authConfigured || !user;

  useEffect(() => {
    if (isLocalDemoMode) {
      queueMicrotask(() => setLoading(false));
      return;
    }

    let active = true;
    fetch("/api/orders")
      .then(async (res) => {
        const raw = res.ok ? await res.json() : { orders: [] };
        const payload = raw?.success ? raw.data : raw;
        if (active) {
          setRemoteOrders(payload?.orders ?? []);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isLocalDemoMode]);

  const orders = isLocalDemoMode ? demoOrders : remoteOrders;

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
      if (isLocalDemoMode) {
        const res = submitDemoFeedback({
          orderId: activeItem.orderId,
          orderItemId: activeItem.item.id,
          productId: activeItem.item.productId,
          productName: activeItem.item.productName,
          productBrand: activeItem.item.productBrand,
          productCategory: activeItem.item.productCategory,
          selectedSize: activeItem.item.selectedSize,
          fitRating,
          outcome,
          returnReason:
            outcome === "Keep" ? "None - Keeping It" : returnReason,
          comment,
        });
        if (!res.ok) {
          showToast(res.error || "Feedback already submitted.");
          return;
        }
        showToast("Demo fit feedback recorded in this browser!");
        setActiveItem(null);
        return;
      }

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
        const errMsg =
          typeof data?.error === "string"
            ? data.error
            : data?.error?.message;
        showToast(errMsg || "Failed to record feedback");
        return;
      }
      setRemoteOrders((prev) =>
        prev.map((o) =>
          o.id === activeItem.orderId
            ? {
                ...o,
                items: o.items.map((it) =>
                  it.id === activeItem.item.id
                    ? { ...it, feedbackSubmitted: true }
                    : it
                ),
              }
            : o
        )
      );
      showToast("Fit feedback recorded & synced to Store Insights!");
      setActiveItem(null);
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
            {isLocalDemoMode
              ? "Local demo orders — activity recorded in this browser."
              : "Submit post-order fit ratings and return reasons to calibrate future size recommendations."}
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
      ) : orders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#D4D5D9] p-12 text-center space-y-3">
          <PackageCheck className="mx-auto h-10 w-10 text-[#686B78]" />
          <h2 className="text-base font-extrabold text-[#282C3F]">
            No demo orders placed yet
          </h2>
          <p className="text-xs text-[#686B78]">
            Add items or a complete Lookbook outfit to your bag and place a mock
            order to test the fit-feedback loop.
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
                      {order.pincode ? ` (${order.pincode})` : ""}
                    </p>
                    <p className="mt-0.5 text-[11px] font-semibold text-[#535766] tabular-nums">
                      Delivery:{" "}
                      {order.deliveryMethod === "express" ? "Express" : "Standard"}{" "}
                      ·{" "}
                      {(order.shipping ?? 0) === 0
                        ? "FREE"
                        : `₹${(order.shipping ?? 0).toLocaleString("en-IN")}`}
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

                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href={(() => {
                          const catalogMatch = DEV_PREVIEW_CATALOGUE.find(
                            (p) => p.id === item.productId
                          );
                          return getMyntraRedirectTarget({
                            name: item.productName,
                            brand: item.productBrand,
                            color: catalogMatch?.color ?? "",
                            productType: catalogMatch?.productType ?? item.productName,
                            department: catalogMatch?.department,
                            sourceUrl: catalogMatch?.sourceUrl ?? null,
                            isDemo: catalogMatch
                              ? catalogMatch.isDemo
                              : order.isSimulation,
                          }).url;
                        })()}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-[#D4D5D9] bg-white px-3 py-2 text-xs font-bold text-[#282C3F] hover:border-[#FF3F6C] hover:text-[#FF3F6C]"
                      >
                        Pay on Myntra <ExternalLink className="h-3.5 w-3.5" />
                      </a>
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
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Fit Feedback Modal */}
      <Dialog
        open={Boolean(activeItem)}
        onOpenChange={(open) => {
          if (!open) setActiveItem(null);
        }}
      >
        <DialogContent className="w-full max-w-md sm:max-w-md rounded-2xl bg-white p-6 shadow-2xl">
          {activeItem && (
            <form onSubmit={handleSubmitFeedback} className="space-y-4">
              <DialogHeader className="text-left space-y-1">
                <DialogTitle className="text-lg font-extrabold text-[#282C3F]">
                  How did {activeItem.item.productName} fit?
                </DialogTitle>
                <DialogDescription className="text-xs text-[#686B78]">
                  Ordered Size: <strong>{activeItem.item.selectedSize}</strong>
                </DialogDescription>
              </DialogHeader>

              <div>
                <Label
                  htmlFor={ratingSelectId}
                  className="text-xs font-extrabold uppercase text-[#535766]"
                >
                  Fit Rating
                </Label>
                <select
                  id={ratingSelectId}
                  value={fitRating}
                  onChange={(e) => setFitRating(e.target.value as FitRating)}
                  className="mt-1.5 h-9 w-full rounded-lg border border-[#D4D5D9] bg-white px-3 text-sm font-semibold"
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
                        className={`rounded-lg border py-2 text-xs font-bold transition ${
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
                  <Label
                    htmlFor={reasonSelectId}
                    className="text-xs font-extrabold uppercase text-[#535766]"
                  >
                    Return / Exchange Reason
                  </Label>
                  <select
                    id={reasonSelectId}
                    value={returnReason}
                    onChange={(e) => setReturnReason(e.target.value)}
                    className="mt-1.5 h-9 w-full rounded-lg border border-[#D4D5D9] bg-white px-3 text-sm font-semibold"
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
                <Label
                  htmlFor={commentId}
                  className="text-xs font-extrabold uppercase text-[#535766]"
                >
                  Quick Note (Optional)
                </Label>
                <Textarea
                  id={commentId}
                  rows={2}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="e.g. Shoulders felt slightly snug..."
                  className="mt-1.5 text-sm"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setActiveItem(null)}
                  className="flex-1 border-[#D4D5D9] text-xs font-bold text-[#535766]"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 bg-[#FF3F6C] text-xs font-extrabold uppercase text-white hover:bg-[#E62E5A]"
                >
                  {submitting ? "Saving..." : "Submit Feedback"}
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
