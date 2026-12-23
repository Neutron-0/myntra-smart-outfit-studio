import React from "react";
import Link from "next/link";
import { MyntraRibbonBar } from "@/components/motion/FashionVectors";

export function Footer() {
  return (
    <footer className="border-t border-[#E9E9ED] bg-[#FAFBFC] text-[#535766]">
      <div className="mx-auto max-w-[1400px] px-4 py-10 sm:px-6">
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
          <div className="space-y-3">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#282C3F]">
              Online Shopping
            </h2>
            <ul className="space-y-1.5 text-xs">
              <li>
                <Link href="/?department=Men" className="hover:text-[#282C3F]">
                  Men
                </Link>
              </li>
              <li>
                <Link href="/?department=Women" className="hover:text-[#282C3F]">
                  Women
                </Link>
              </li>
              <li>
                <Link href="/?department=Unisex" className="hover:text-[#282C3F]">
                  Unisex
                </Link>
              </li>
              <li>
                <Link href="/?category=Footwear" className="hover:text-[#282C3F]">
                  Footwear
                </Link>
              </li>
              <li>
                <Link href="/?category=Accessories" className="hover:text-[#282C3F]">
                  Accessories
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#282C3F]">
              Myntra Studio
            </h2>
            <ul className="space-y-1.5 text-xs">
              <li>
                <Link href="/lookbook" className="hover:text-[#282C3F]">
                  Interactive Lookbook
                </Link>
              </li>
              <li>
                <Link href="/orders" className="hover:text-[#282C3F]">
                  Orders &amp; Fit Feedback
                </Link>
              </li>
              <li>
                <Link href="/insights" className="hover:text-[#282C3F]">
                  Store Insights
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#282C3F]">
              Fit Confidence
            </h2>
            <p className="text-xs leading-relaxed text-[#686B78]">
              Chart-backed garment measurements and buyer feedback loops help
              reduce size uncertainty before you check out.
            </p>
          </div>

          <div className="space-y-3">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#282C3F]">
              Catalogue Provenance
            </h2>
            <MyntraRibbonBar className="h-[2px] w-16" />
            <p className="text-xs leading-relaxed text-[#686B78]">
              Independent hackathon prototype inspired by Myntra&apos;s
              fashion-commerce experience. Bundled 24-item demonstration
              catalogue with editorial Unsplash photography (not live Myntra
              SKU inventory).
            </p>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[#E9E9ED] pt-5 text-[11px] text-[#7E818C]">
          <span>
            Myntra Studio — Independent Hackathon Prototype (Not an Official
            Myntra Service)
          </span>
          <span>Snapshot 2026-12-22</span>
        </div>
      </div>
    </footer>
  );
}
