# Phase 1 — Repository, Live Deployment & Engineering Audit

**Project:** Myntra Smart Outfit Builder & Size-Confidence Storefront (`wmy`)  
**Repository:** `https://github.com/Neutron-0/myntra-smart-outfit-studio` (`main` @ `1181b8c`)  
**Live Deployment:** `https://wmy-two.vercel.app`  
**Audit Date:** 2026-12-22  

---

## 1. Executive Summary

The current application is a working Next.js 16.5.3 (App Router, Turbopack, `cacheComponents: true`) + React 19 + Tailwind CSS v4 + Node 24 `node:sqlite` prototype that implements the core user flows: catalog filtering, 4-slot Lookbook outfit builder with shareable links, Size & Fit Confidence advisor, Cart/Mock Checkout, post-order Fit Feedback, Store Insights, and a keyword-based "AI Stylist."

However, the audit uncovered **critical data-authenticity, persistence, UI/accessibility, and calculation gaps** that would cost significant points under the 100-point hackathon rubric:
1. **Synthetic Data & Artwork:** All 24 products, prices, ratings, and SVG illustrations are hardcoded/generated in `src/lib/seed-data.ts` and `src/lib/product-art.ts` with no traceable source URLs or real product photography.
2. **Ephemeral Vercel Persistence:** `src/lib/db.ts` writes SQLite to `/tmp/myntra.db` when `process.env.VERCEL` is set. Serverless cold starts or multi-instance scaling wipe user-created outfits, orders, and fit feedback.
3. **Seeded Data Integrity Bug:** In `src/lib/db.ts`, seeded order `ord1` has items totaling `₹4,798` (`2499 + 2299`) but records `subtotal = 3598`; `ord2` has items totaling `₹3,698` (`1899 + 1799`) but records `subtotal = 4698`.
4. **Statistical Honesty Gap:** `src/lib/size-advisor.ts` outputs `64%–97%` Fit Confidence even when `feedbackSkew` is `undefined` or zero, and does not use actual garment measurements (chest/waist/length) or distinguish low-evidence estimates from feedback-backed predictions.
5. **Misleading "AI Stylist" Labeling:** `src/lib/stylist.ts` uses regex keyword matching (`/party|club|date.../`) and price sorting, yet the UI markets it as **"Myntra AI Stylist"**.
6. **Live Deployment & Mobile UX Defects:** Observed on `https://wmy-two.vercel.app` at `390×844` (header pill wrapping, AI Stylist button clipping, `/insights` table clipping, overlapping SVG text/rating badges, non-bag accessories showing handbag SVGs, and modals lacking native `<dialog>` / `Escape` / accessible labels).

---

## 2. Baseline Test, Lint & Build Results

Executed with a disposable SQLite database (`$env:MYNTRA_DB_PATH="$env:TEMP\myntra_audit.db"`):

| Check | Command | Result | Notes |
|---|---|---|---|
| Unit & Query Tests | `npm test` (Vitest 5.1.2) | **8/8 passed** (2 files) | Covers `db.ts` seeding, `size-advisor.ts`, `stylist.ts`, `queries.ts`. **Zero API route tests, zero component tests, zero transaction-rollback tests.** |
| Linter | `npm run lint` (ESLint 10) | **0 errors, 8 warnings** | All 8 warnings are `@next/next/no-img-element` across `lookbook`, `orders`, `AiStylistModal`, `CartDrawer`, `ProductCard`, `ProductDetailModal`. |
| Production Build | `npm run build` (Next 16.5.3) | **Passed** | All 8 `/api/*` routes marked `ƒ (Dynamic)`; `/`, `/lookbook`, `/orders`, `/insights` prerendered as `○ (Static)`. |

---

## 3. Repository Architecture & Feature Inventory

### Confirmed Functional Features
- **Catalog & Filters (`src/app/page.tsx`, `src/app/api/products/route.ts`, `src/lib/queries.ts`):** Category, Occasion (`Casual`, `Ethnic`, `Party`, `Office`), Budget Range presets + slider, Size Availability, Search, and Sort all query SQLite cleanly.
- **Outfit Builder (`src/app/lookbook/page.tsx`, `src/app/api/outfits/route.ts`, `src/app/api/outfits/[shareCode]/route.ts`):** 4-slot selection (`Tops`, `Bottoms`, `Footwear`, `Accessories`), combined price/MRP savings, saving to SQLite with generated `MYN-XXXXXX` share codes, and hydrating via `?outfit=<shareCode>`.
- **Size Advisor (`src/lib/size-advisor.ts`, `src/app/api/size-advisor/route.ts`, `src/components/FitProfileModal.tsx`, `src/components/ProductDetailModal.tsx`):** Computes `S/M/L/XL` and `sizeBreakdown`, persists `fit_profiles` by `sessionId`, and reads `fit_feedback` skew per product.
- **Cart, Checkout & Feedback Loop (`src/components/CartDrawer.tsx`, `src/app/orders/page.tsx`, `src/app/api/orders/route.ts`, `src/app/api/feedback/route.ts`):** Persists orders, applies `OUTFIT15` (15%) and `MYNTRA10` (10%) coupons server-side, records per-item fit feedback, and aggregates metrics in `GET /api/insights`.

### Incomplete, Broken, or Flawed Areas (Code-Level Evidence)

| Area | File & Evidence | Issue |
|---|---|---|
| **Synthetic Catalog & Art** | `src/lib/seed-data.ts`, `src/lib/product-art.ts` | 24 fabricated products; `product-art.ts` renders 4 generic silhouettes (`Accessories` always draws a handbag, even for Fossil Watch & Diesel Bracelet). |
| **Seeded Order Math Bug** | `src/lib/db.ts` (`ord1`, `ord2`) | `ord1` items = `2499 + 2299 = 4798`, stored `subtotal = 3598`. `ord2` items = `1899 + 1799 = 3698`, stored `subtotal = 4698`. |
| **Non-Transactional Order Write** | `src/app/api/orders/route.ts` | `INSERT INTO orders` and `INSERT INTO order_items` loop run without `BEGIN` / `COMMIT` / `ROLLBACK`; partial failure leaves orphaned order headers. |
| **Ephemeral Persistence & No Auth** | `src/lib/db.ts` (`process.env.VERCEL`), `src/app/api/orders/route.ts` | `/tmp/myntra.db` resets on Vercel cold starts. `GET /api/orders` returns all users' orders globally; `sessionId` in `FitProfileModal` is hardcoded `"default-shopper"`. |
| **Size Availability Static** | `src/lib/seed-data.ts` (`sizes_json`) | Sizes are a static array (`["S","M","L","XL"]`) with no per-size stock count, no size-chart measurements (chest/waist/inseam), and no out-of-stock handling. |
| **Unvalidated API Inputs** | `src/app/api/feedback/route.ts`, `src/app/api/outfits/route.ts` | `feedback/route.ts` accepts arbitrary `fitRating`/`outcome` strings without enum validation and allows duplicate feedback for the same `(order_id, product_id)`. |
| **Stale Cart Confidence** | `src/context/StoreContext.tsx` | `CartItem` snapshots `fitConfidence` at add-to-cart time; updating `fitProfile` later updates catalog cards but leaves cart badges stale. |
| **Client-Side `/insights` Fetch** | `src/app/insights/page.tsx` | Uses `fetch("/api/insights")` inside `useEffect` without error handling or retry; if aborted during client-side transition, UI stays stuck on skeleton cards. |

---

## 4. Live Deployment Audit (`https://wmy-two.vercel.app`)

Inspected via real headless browser at **1440×900 (desktop)** and **390×844 (mobile)**:
- **Public Access:** HTTP 200 across `/`, `/lookbook`, `/orders`, `/insights` with zero console errors.
- **Desktop (`1440×900`):** No horizontal overflow; 3-column grid and Lookbook/Insights layouts render cleanly, except:
  - Product card rating pill (`4.8 | 640`) overlaps the baked-in brand/subtitle SVG text at the bottom of cards.
  - Client-side navigation from `/orders` to `/insights` stalled once on skeleton cards (`status: 0` on `/api/insights`), whereas hard refresh succeeded (`200 OK`).
- **Mobile (`390×844`) Visual & Responsive Defects:**
  1. **Header `"My Fit: L"` pill wraps** across 3 lines into a `~65.6×61.6px` circle, misaligning the top bar.
  2. **AI Stylist modal `CURATE` button clips** against the modal's right border because the prompt input row does not wrap or shrink.
  3. **`/insights` Product Fit Health table** (`410.2px`) overflows its `311.2px` container, clipping the `Return/Exchange Rate` column without a scroll indicator.
  4. **`/lookbook` `<h1>`** sits flush against the sticky header border.
- **Accessibility Defects (per `modern-web-guidance`):**
  - Modals and Cart Drawer use `div.fixed.inset-0` instead of native `<dialog>` (`showModal()`), lack `role="dialog"` / `aria-modal="true"`, do not trap focus or set `inert`, and `Escape` does not close Product Detail or AI Stylist modals.
  - Mobile AI Stylist icon button, AI Stylist close button, and Cart `-`/`+` buttons lack accessible names (`aria-label`).
  - Form inputs in `ProductDetailModal`, `/lookbook`, and `CartDrawer` lack `<label for="id">` associations and `autocomplete` attributes.

---

## 5. Risks & Blockers

1. **Data Provenance Blocker:** Unauthorized scraping of Myntra.com violates ToS. Admitad's Myntra Content CPS feed requires publisher approval (and 45–74 day validation cycles). Phase 2 must use either organizer-provided data, an approved affiliate feed, or an **honestly labeled, legally licensed open fashion dataset / real open-source photography** without claiming it is live Myntra inventory.
2. **Vercel SQLite Data Loss:** Any demo judged across multiple serverless instances or after idle recycling will lose newly placed orders and saved outfits unless migrated to managed PostgreSQL (Supabase or Neon).
3. **24-Hour Scope Risk:** Attempting full user auth + external LLM + Postgres migration + full UI redesign simultaneously risks incomplete flows. Sequencing must prioritize **Database + Real Catalog -> UI/A11y Polish -> Intelligence & Analytics**.
