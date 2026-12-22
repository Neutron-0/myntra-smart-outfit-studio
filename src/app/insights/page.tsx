"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  BarChart3,
  Bookmark,
  Package,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import type { InsightsSummary } from "@/lib/types";

export default function InsightsPage() {
  const [data, setData] = useState<InsightsSummary | null>(null);
  const [loading, setLoading] = useState(true);

  const loadInsights = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/insights");
      const json = (await res.json()) as InsightsSummary;
      setData(json);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetch("/api/insights")
      .then((res) => res.json())
      .then((json: InsightsSummary) => {
        if (active) {
          setData(json);
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#282C3F]">
            Store Insights &amp; Fit-Feedback Loop
          </h1>
          <p className="text-sm text-[#535766]">
            Live analytics from Lookbook saves, Fit Confidence advisor, and
            post-order return reasons.
          </p>
        </div>
        <button
          type="button"
          onClick={loadInsights}
          className="flex items-center gap-1.5 rounded-lg border border-[#D4D5D9] px-3.5 py-2 text-xs font-bold text-[#282C3F] hover:bg-[#F5F5F6]"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh Live Data
        </button>
      </div>

      {loading || !data ? (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-xl bg-[#F5F5F6]"
            />
          ))}
        </div>
      ) : (
        <>
          {/* KPI Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-[#EAEAEC] bg-white p-5">
              <div className="flex items-center justify-between text-xs font-bold uppercase text-[#7E818C]">
                <span>Avg Fit Confidence</span>
                <ShieldCheck className="h-4 w-4 text-[#03A685]" />
              </div>
              <p className="mt-2 text-3xl font-extrabold text-[#03A685]">
                {data.kpis.avgFitConfidence !== null ? `${data.kpis.avgFitConfidence}%` : "—"}
              </p>
              <p className="mt-1 text-xs text-[#535766]">
                Across advised checkout items
              </p>
            </div>

            <div className="rounded-2xl border border-[#EAEAEC] bg-white p-5">
              <div className="flex items-center justify-between text-xs font-bold uppercase text-[#7E818C]">
                <span>Saved Outfits</span>
                <Bookmark className="h-4 w-4 text-[#FF3F6C]" />
              </div>
              <p className="mt-2 text-3xl font-extrabold text-[#282C3F]">
                {data.kpis.totalSavedOutfits}
              </p>
              <p className="mt-1 text-xs text-[#535766]">
                Total Lookbook saves &amp; remixes
              </p>
            </div>

            <div className="rounded-2xl border border-[#EAEAEC] bg-white p-5">
              <div className="flex items-center justify-between text-xs font-bold uppercase text-[#7E818C]">
                <span>Total Orders</span>
                <Package className="h-4 w-4 text-[#282C3F]" />
              </div>
              <p className="mt-2 text-3xl font-extrabold text-[#282C3F]">
                {data.kpis.totalOrders}
              </p>
              <p className="mt-1 text-xs text-[#535766]">
                {data.kpis.totalFeedback} fit feedback entries logged
              </p>
            </div>

            <div className="rounded-2xl border border-[#EAEAEC] bg-white p-5">
              <div className="flex items-center justify-between text-xs font-bold uppercase text-[#7E818C]">
                <span>Return / Exchange Rate</span>
                <AlertTriangle className="h-4 w-4 text-[#FF905A]" />
              </div>
              <p className="mt-2 text-3xl font-extrabold text-[#FF905A]">
                {data.kpis.returnExchangeRate !== null ? `${data.kpis.returnExchangeRate}%` : "—"}
              </p>
              <p className="mt-1 text-xs text-[#535766]">
                Based on post-order feedback
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Most Saved Outfits */}
            <section className="rounded-2xl border border-[#EAEAEC] bg-white p-5 lg:col-span-6 space-y-4">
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
              <div className="space-y-3">
                {data.mostSavedOutfits.map((o, idx) => (
                  <div
                    key={o.id}
                    className="flex items-center justify-between rounded-xl border border-[#F5F5F6] bg-[#FAFAFB] p-3"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#282C3F] text-xs font-extrabold text-white">
                        #{idx + 1}
                      </span>
                      <div>
                        <p className="text-sm font-extrabold text-[#282C3F]">
                          {o.title}
                        </p>
                        <p className="text-xs text-[#7E818C]">
                          {o.occasion} · ₹
                          {o.totalPrice.toLocaleString("en-IN")}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="rounded-full bg-[#FFF0F4] px-2.5 py-1 text-xs font-extrabold text-[#FF3F6C]">
                        {o.savesCount} saves
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Top Sizing Issues & Return Reasons */}
            <section className="rounded-2xl border border-[#EAEAEC] bg-white p-5 lg:col-span-6 space-y-5">
              <div className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-[#FF3F6C]" />
                <h2 className="text-base font-extrabold text-[#282C3F]">
                  Top Sizing Issues
                </h2>
              </div>

              <div className="space-y-3">
                {data.topSizingIssues.map((issue) => (
                  <div key={issue.issue} className="space-y-1">
                    <div className="flex justify-between text-xs font-bold">
                      <span className="text-[#282C3F]">{issue.issue}</span>
                      <span className="text-[#535766]">
                        {issue.count} {issue.count === 1 ? "report" : "reports"} ({issue.percentage}%)
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#F5F5F6]">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#FF3F6C] to-[#FF905A]"
                        style={{ width: `${Math.max(8, issue.percentage)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="border-t border-[#EAEAEC] pt-4">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#535766]">
                  Return &amp; Exchange Reasons
                </h3>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {data.returnReasons.map((r) => (
                    <span
                      key={r.reason}
                      className="rounded-lg border border-[#EAEAEC] bg-[#FAFAFB] px-3 py-1.5 text-xs font-bold text-[#282C3F]"
                    >
                      {r.reason}:{" "}
                      <strong className="text-[#FF3F6C]">{r.count}</strong>
                    </span>
                  ))}
                </div>
              </div>
            </section>
          </div>

          {/* Product Fit Health Table */}
          <section className="rounded-2xl border border-[#EAEAEC] bg-white p-5 space-y-4">
            <h2 className="text-base font-extrabold text-[#282C3F]">
              Product Fit Health &amp; Size-Chart Alerts
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#EAEAEC] text-[11px] font-extrabold uppercase text-[#7E818C]">
                    <th className="py-2.5 pr-4">Product</th>
                    <th className="py-2.5 pr-4">Category</th>
                    <th className="py-2.5 pr-4">Feedback</th>
                    <th className="py-2.5 pr-4">Top Sizing Signal</th>
                    <th className="py-2.5">Return/Exchange Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F5F5F6]">
                  {data.productFitHealth.map((row) => (
                    <tr key={row.productId}>
                      <td className="py-3 pr-4">
                        <p className="font-extrabold text-[#282C3F]">
                          {row.productName}
                        </p>
                        <p className="text-[11px] text-[#7E818C]">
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
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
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
          </section>
        </>
      )}
    </div>
  );
}
