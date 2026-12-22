# Myntra Smart Outfit Builder & Size-Confidence Storefront

> **Discover the right pieces, build a complete outfit, understand your fit, and shop with greater confidence.**

An independent hackathon prototype built for the **Myntra Smart Outfit Builder & Size-Confidence Storefront** problem statement.

> **Important Notice:** This is an **independent hackathon prototype**, not an official Myntra service. The bundled 24-item product catalogue (`src/data/catalogue/products.json`) uses independently sourced demonstration data and editorial Unsplash fashion photography (`isDemo: true`) rather than live Myntra SKU inventory or verified stock.

---

## Problem Statement

Online fashion shoppers frequently hesitate before purchasing—or end up returning orders—because they are unsure:
1. What clothing combinations work together for a specific occasion.
2. Whether a complete look fits their budget.
3. Which size will actually fit them comfortably across different garment cuts.

---

## Key Features

1. **Interactive Fashion Catalogue & Smart Filters (`/`)**
   - Filter 24 demonstration items by **Department** (`All` 24 / `Men` 12 / `Women` 10 / `Unisex` 2), **Category** (`Tops`, `Bottoms`, `Footwear`, `Accessories`), **Occasion** (`Casual`, `Ethnic`, `Party`, `Office`), **Garment Cut** (`Slim`, `Regular`, `Relaxed`), **Brand**, **Size**, **Budget**, and **Search**.
   - Includes **Recently Viewed** history and accessible native `<dialog>` product detail views.

2. **Interactive Lookbook & Outfit Compatibility Engine (`/lookbook`)**
   - 4-slot Outfit Studio (`Top / Kurta`, `Bottoms`, `Footwear`, `Accessory`) with live combined pricing, MRP savings, and slot-level search/filtering.
   - **Explainable 5-Dimension Compatibility Engine** (`src/lib/outfit-compatibility.ts`) evaluating **Occasion (30%)**, **Colour Coordination (25%)**, **Garment Silhouette & Cut (25%)**, **Completeness (20%)**, and **Budget**—with transparent explanations and actionable improvements.
   - **Deterministic Smart Look Recommender** (`src/lib/stylist.ts`) generating unique catalogue-grounded outfits without fake AI claims.
   - **Client-Only Shareable Outfit URLs** (`src/lib/outfit-share.ts`) reconstructing looks in any fresh browser without exposing private measurements.

3. **Chart-Aware, Evidence-Weighted Size & Fit Confidence Advisor (`src/lib/size-advisor.ts`)**
   - Collects height, weight, and preferred fit (`Slim`, `Regular`, `Relaxed`) and compares against garment size-chart measurements (`chestCm`, `waistCm`) and cut adjustments.
   - Explicitly separates **Limited** (rule-based estimate), **Moderate** (measurement-matched), and **High** (feedback-calibrated) evidence levels instead of inventing false statistical certainty.

4. **Guest-First Demo Mode, Shopping Bag, Mock Checkout & Fit-Feedback Loop (`/orders`, `/insights`)**
   - Works out-of-the-box without backend credentials via versioned browser `localStorage` (`myntra_studio_demo_store`).
   - Supports live Fit Confidence updates inside the Shopping Bag, **Mock Checkout Simulation** (with `OUTFIT15` / `MYNTRA10` demo coupons), post-order **Fit Feedback** (`Perfect Fit`, `Runs Small`, `Runs Large`, `Keep` / `Exchange` / `Return`), and live **Store Insights** with a **Reset Demo Data** button for repeatable judging.

---

## Architecture & Tech Stack

- **Framework:** Next.js 16.5.3 (App Router, `cacheComponents: true`, `src/proxy.ts`)
- **UI:** React 19, TypeScript, Tailwind CSS v4, Lucide Icons, native HTML `<dialog>` (`NativeDialog.tsx`)
- **Domain & Demo Persistence:** Pure TypeScript engines (`outfit-compatibility.ts`, `stylist.ts`, `size-advisor.ts`, `catalogue-quality.ts`, `outfit-share.ts`) + versioned `localStorage` (`demo-store.ts`)
- **Backend Scaffold (Optional / Unprovisioned):** Supabase PostgreSQL + Supabase Auth (`@supabase/ssr`), SQL migrations in `supabase/migrations/`, and transactional checkout RPC (`place_order_tx`)
- **Testing & Quality:** Vitest (`npm test`), ESLint (`npm run lint`), Next.js Production Build (`npm run build`)

---

## Local Development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). No `.env.local` or database setup is required to run the full **Guest Demo Mode**.

### Production Build & Verification

```bash
npm test
npm run lint
npm run build
npm run start
```

### Optional Environment Configuration

See `.env.example` for optional Supabase PostgreSQL & Auth variables (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`). Without these variables, the app runs seamlessly in Guest Demo Mode using browser-local persistence.

---

## Catalogue Provenance & Limitations

- **Verified Live Myntra Feed Records:** `0` (Admitad `myntra-content-10-cps-in` publisher approval is not provisioned; no unauthorized scraping was performed).
- **Demonstration Records:** `24` curated Men (`12`), Women (`10`), and Unisex (`2`) items in `src/data/catalogue/products.json`, using editorial Unsplash photography (`Unsplash License (Demo Fixture)`, snapshot `2026-12-22`).
- **Persistence Scope:** In Guest Demo Mode, saved outfits, demo orders, fit feedback, and Store Insights are stored locally in the browser (`localStorage`) and do not sync across devices.
- **Reference Deployment:** `https://wmy-two.vercel.app` (initial prototype deployment; Phase 6 changes are on branch `phase-6/hackathon-finalization`).

---

## Judge Demonstration Walkthrough

See [docs/hackathon/DEMO_SCRIPT.md](docs/hackathon/DEMO_SCRIPT.md) for a concise 3–5 minute live presentation script.
