"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  AlertTriangle,
  BarChart3,
  Bookmark,
  Package,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useStore } from "@/context/StoreContext";
import { computeDemoInsights } from "@/lib/demo-store";
import { DEV_PREVIEW_CATALOGUE } from "@/lib/dev-preview-catalogue";
import { fadeUpVariants } from "@/lib/motion/presets";
import type { InsightsSummary } from "@/lib/types";

export default function InsightsPage() {
  const { user, authConfigured, demoStoreSnapshot, resetDemoData } = useStore();
  const [remoteData, setRemoteData] = useState<InsightsSummary | null>(null);
  const [loading, setLoading] = useState(true);

  const isLocalDemoMode = !authConfigured || !user;

  const localInsights = useMemo(
    () => computeDemoInsights(demoStoreSnapshot, DEV_PREVIEW_CATALOGUE),
    [demoStoreSnapshot]
  );

  const loadRemote = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/insights");
      if (res.ok) {
        const json = await res.json();
        const payload = (json?.success ? json.data : json) as InsightsSummary;
        setRemoteData(payload);
      } else {
        setRemoteData(null);
      }
    } catch {
      setRemoteData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isLocalDemoMode) {
      queueMicrotask(() => setLoading(false));
      return;
    }
    let active = true;
    fetch("/api/insights")
      .then(async (res) => {
        const raw = res.ok ? await res.json() : null;
        const json = raw
          ? ((raw?.success ? raw.data : raw) as InsightsSummary)
          : null;
        if (active) {
          setRemoteData(json);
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

  const data = isLocalDemoMode || !remoteData ? localInsights : remoteData;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#282C3F]">
            Store Insights &amp; Fit-Feedback Loop
          </h1>
          <p className="mt-1 text-sm text-[#535766]">
            {isLocalDemoMode || !remoteData
              ? "Demo analytics — activity recorded in this browser."
              : "Live PostgreSQL aggregations from Lookbook saves and post-order feedback."}
          </p>
        </div>
        {isLocalDemoMode ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={resetDemoData}
            className="border-[#D4D5D9] text-xs font-bold text-[#535766] hover:border-[#FF3F6C] hover:text-[#FF3F6C]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Demo Data
          </Button>
        ) : (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={loadRemote}
            className="border-[#D4D5D9] text-xs font-bold text-[#282C3F]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh Live Data
          </Button>
        )}
      </div>

      {loading ? (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-28 rounded-2xl" />
          ))}
        </div>
      ) : (
        <>
          {/* KPI Cards */}
          <motion.div
            initial="hidden"
            animate="visible"
            variants={fadeUpVariants}
            className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4 tabular-nums"
          >
            <div className="rounded-2xl border border-[#EAEAEC] bg-white p-4 sm:p-5">
              <div className="flex items-center justify-between text-[11px] font-bold uppercase text-[#686B78]">
                <span>Avg Fit Confidence</span>
                <ShieldCheck className="h-4 w-4 text-[#03A685]" />
              </div>
              <p className="mt-2 text-2xl sm:text-3xl font-extrabold text-[#03A685]">
                {data.kpis.avgFitConfidence !== null
                  ? `${data.kpis.avgFitConfidence}%`
                  : "—"}
              </p>
              <p className="mt-1 text-xs text-[#535766]">
                {data.kpis.totalOrders > 0
                  ? "Across demo checkout items"
                  : "No orders recorded yet"}
              </p>
            </div>

            <div className="rounded-2xl border border-[#EAEAEC] bg-white p-4 sm:p-5">
              <div className="flex items-center justify-between text-[11px] font-bold uppercase text-[#686B78]">
                <span>Saved Outfits</span>
                <Bookmark className="h-4 w-4 text-[#FF3F6C]" />
              </div>
              <p className="mt-2 text-2xl sm:text-3xl font-extrabold text-[#282C3F]">
                {data.kpis.totalSavedOutfits}
              </p>
              <p className="mt-1 text-xs text-[#535766]">
                {data.mostSavedOutfits.length} saved{" "}
                {data.mostSavedOutfits.length === 1 ? "look" : "looks"}
              </p>
            </div>

            <div className="rounded-2xl border border-[#EAEAEC] bg-white p-4 sm:p-5">
              <div className="flex items-center justify-between text-[11px] font-bold uppercase text-[#686B78]">
                <span>Demo Orders</span>
                <Package className="h-4 w-4 text-[#282C3F]" />
              </div>
              <p className="mt-2 text-2xl sm:text-3xl font-extrabold text-[#282C3F]">
                {data.kpis.totalOrders}
              </p>
              <p className="mt-1 text-xs text-[#535766]">
                {data.kpis.totalFeedback} feedback{" "}
                {data.kpis.totalFeedback === 1 ? "entry" : "entries"}
              </p>
            </div>

            <div className="rounded-2xl border border-[#EAEAEC] bg-white p-4 sm:p-5">
              <div className="flex items-center justify-between text-[11px] font-bold uppercase text-[#686B78]">
                <span>Return / Exchange</span>
                <AlertTriangle className="h-4 w-4 text-[#FF905A]" />
              </div>
              <p className="mt-2 text-2xl sm:text-3xl font-extrabold text-[#FF905A]">
                {data.kpis.returnExchangeRate !== null
                  ? `${data.kpis.returnExchangeRate}%`
                  : "—"}
              </p>
              <p className="mt-1 text-xs text-[#535766]">
                {data.kpis.totalFeedback > 0
                  ? "From recorded fit feedback"
                  : "Awaiting feedback"}
              </p>
            </div>
          </motion.div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Most Saved Outfits */}
            <section className="space-y-4 rounded-2xl border border-[#EAEAEC] bg-white p-5 lg:col-span-6">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-extrabold text-[#282C3F]">
                  Most-Saved Outfits
                </h2>
                <Link
                  href="/lookbook"
                  className="text-xs font-bold text-[#FF3F6C] hover:underline"
                >
                  Open Lookbook →
                </Link>
              </div>
              {data.mostSavedOutfits.length === 0 ? (
                <p className="py-6 text-center text-xs text-[#686B78]">
                  No outfits saved yet. Create and save a look in the Lookbook.
                </p>
              ) : (
                <div className="space-y-3">
                  {data.mostSavedOutfits.map((o, idx) => (
                    <div
                      key={o.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[#F5F5F6] bg-[#FAFAFB] p-3"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#282C3F] text-xs font-extrabold text-white">
                          #{idx + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-extrabold text-[#282C3F]">
                            {o.title}
                          </p>
                          <p className="text-xs tabular-nums text-[#686B78]">
                            {o.occasion} · ₹{o.totalPrice.toLocaleString("en-IN")}
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 whitespace-nowrap rounded-full bg-[#FFF0F4] px-2.5 py-1 text-xs font-extrabold tabular-nums text-[#FF3F6C]">
                        {o.savesCount} {o.savesCount === 1 ? "save" : "saves"}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Top Sizing Issues & Return Reasons */}
            <section className="space-y-5 rounded-2xl border border-[#EAEAEC] bg-white p-5 lg:col-span-6">
              <div className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-[#FF3F6C]" />
                <h2 className="text-base font-extrabold text-[#282C3F]">
                  Top Sizing Issues
                </h2>
              </div>

              {data.topSizingIssues.length === 0 ? (
                <p className="py-4 text-center text-xs text-[#686B78]">
                  No sizing issues recorded yet. Submit feedback on a demo order
                  in Orders.
                </p>
              ) : (
                <div className="space-y-3">
                  {data.topSizingIssues.map((issue) => (
                    <div key={issue.issue} className="space-y-1">
                      <div className="flex justify-between text-xs font-bold tabular-nums">
                        <span className="text-[#282C3F]">{issue.issue}</span>
                        <span className="text-[#535766]">
                          {issue.count} {issue.count === 1 ? "report" : "reports"}{" "}
                          ({issue.percentage}%)
                        </span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#F5F5F6]">
                        <div
                          className="h-full rounded-full bg-[#FF3F6C]"
                          style={{ width: `${Math.max(8, issue.percentage)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {data.returnReasons.length > 0 && (
                <div className="border-t border-[#EAEAEC] pt-4">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#535766]">
                    Return &amp; Exchange Reasons
                  </h3>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {data.returnReasons.map((r) => (
                      <span
                        key={r.reason}
                        className="rounded-lg border border-[#EAEAEC] bg-[#FAFAFB] px-3 py-1.5 text-xs font-bold tabular-nums text-[#282C3F]"
                      >
                        {r.reason}:{" "}
                        <strong className="text-[#FF3F6C]">{r.count}</strong>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </section>
          </div>

          {/* Product Fit Health */}
          <section className="space-y-4 rounded-2xl border border-[#EAEAEC] bg-white p-5">
            <h2 className="text-base font-extrabold text-[#282C3F]">
              Product Fit Health &amp; Size-Chart Signals
            </h2>

            {data.productFitHealth.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#686B78]">
                Product fit health metrics will appear once feedback is submitted.
              </p>
            ) : (
              <>
                <div className="space-y-3 sm:hidden">
                  {data.productFitHealth.map((row) => (
                    <div
                      key={row.productId}
                      className="space-y-2 rounded-xl border border-[#EAEAEC] bg-[#FAFAFB] p-3.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-extrabold text-[#282C3F]">
                            {row.productName}
                          </p>
                          <p className="text-[11px] text-[#686B78]">
                            {row.brand} · {row.category}
                          </p>
                        </div>
                        <span className="text-xs font-extrabold tabular-nums text-[#282C3F]">
                          {row.returnRate}% return
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            row.topIssue.startsWith("None")
                              ? "bg-[#E6F7F3] text-[#03A685]"
                              : "bg-[#FFF4E5] text-[#EA580C]"
                          }`}
                        >
                          {row.topIssue}
                        </span>
                        <span className="text-[11px] font-semibold tabular-nums text-[#535766]">
                          {row.totalFeedback} feedback
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="hidden overflow-x-auto sm:block">
                  <table className="w-full text-left text-xs tabular-nums">
                    <thead>
                      <tr className="border-b border-[#EAEAEC] text-[11px] font-extrabold uppercase text-[#686B78]">
                        <th scope="col" className="py-2.5 pr-4">
                          Product
                        </th>
                        <th scope="col" className="py-2.5 pr-4">
                          Category
                        </th>
                        <th scope="col" className="py-2.5 pr-4">
                          Feedback
                        </th>
                        <th scope="col" className="py-2.5 pr-4">
                          Top Sizing Signal
                        </th>
                        <th scope="col" className="py-2.5">
                          Return/Exchange Rate
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F5F5F6]">
                      {data.productFitHealth.map((row) => (
                        <tr key={row.productId}>
                          <td className="py-3 pr-4">
                            <p className="font-extrabold text-[#282C3F]">
                              {row.productName}
                            </p>
                            <p className="text-[11px] text-[#686B78]">
                              {row.brand}
                            </p>
                          </td>
                          <td className="py-3 pr-4 font-semibold text-[#535766]">
                            {row.category}
                          </td>
                          <td className="py-3 pr-4 font-bold">
                            {row.totalFeedback}
                          </td>
                          <td className="py-3 pr-4">
                            <span
                              className={`whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                                row.topIssue.startsWith("None")
                                  ? "bg-[#E6F7F3] text-[#03A685]"
                                  : "bg-[#FFF4E5] text-[#EA580C]"
                              }`}
                            >
                              {row.topIssue}
                            </span>
                          </td>
                          <td className="py-3 font-extrabold text-[#282C3F]">
                            {row.returnRate}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </section>
        </>
      )}
    </div>
  );
}
